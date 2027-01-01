use crate::completion::complete;
use crate::provider::TurnError;
use crate::request::{assistant_message, tool_message_with_pictures};
use crate::state::Shared;
use crate::stream::{ApiUsage, Completion};
use crate::thinking::picked_level;
use crate::tool_run::run_tool;
use folio_agent_protocol::{AgentEvent, TurnStatus, Usage};
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};

const MAX_STEPS: usize = 40;
const HISTORY_LIMIT_CHARS: usize = 400_000;

fn request_body(shared: &Shared) -> serde_json::Value {
    let state = shared.state();
    let messages = state.history.request_messages(HISTORY_LIMIT_CHARS);
    shared.provider.request_body(&state.model, picked_level(&state.session), &shared.system_prompt, &messages, shared.mcp.tools())
}

fn add_usage(shared: &Shared, stop: &AtomicBool, usage: &ApiUsage) {
    let event = {
        let mut state = shared.state();
        let context_size = state.contexts.get(&state.model).copied();
        let Some(turn) = state.turn.as_mut() else { return };
        let total = &mut turn.usage;
        total.input_tokens = Some(total.input_tokens.unwrap_or(0) + usage.prompt_tokens);
        total.output_tokens = Some(total.output_tokens.unwrap_or(0) + usage.completion_tokens);
        if let Some(cost) = usage.cost {
            total.cost_usd = Some(total.cost_usd.unwrap_or(0.0) + cost);
        }
        total.context_used = Some(usage.prompt_tokens + usage.completion_tokens);
        total.context_size = context_size;
        AgentEvent::Usage { usage: Usage { ..total.clone() } }
    };
    shared.emit_live(stop, event);
}

fn add_steps(shared: &Shared, count: usize) {
    if let Some(turn) = shared.state().turn.as_mut() {
        turn.steps += count as u32;
    }
}

fn fail(shared: &Shared, stop: &AtomicBool, error: TurnError) {
    if let Some(issue) = error.setup {
        shared.emit_live(stop, AgentEvent::SetupNeeded { issue });
    }
    shared.end_turn(stop, TurnStatus::Failed, Some(error.text));
}

fn status_of(completion: &Completion) -> TurnStatus {
    match completion.finish_reason.as_deref() {
        Some("length") => TurnStatus::MaxTokens,
        Some("content_filter") => TurnStatus::Refused,
        _ => TurnStatus::Completed,
    }
}

pub fn run_turn(shared: Arc<Shared>, stop: Arc<AtomicBool>) {
    for _ in 0..MAX_STEPS {
        let completion = match complete(&shared, &stop, &request_body(&shared)) {
            Ok(completion) => completion,
            Err(error) => return fail(&shared, &stop, error),
        };
        if stop.load(Ordering::SeqCst) {
            return;
        }
        if let Some(usage) = &completion.usage {
            add_usage(&shared, &stop, usage);
        }
        add_steps(&shared, completion.service_steps);
        if let Some(message) = &completion.error {
            if completion.tool_calls.is_empty() {
                return fail(&shared, &stop, shared.provider.reply_error(message));
            }
        }
        if !completion.text.is_empty() || !completion.tool_calls.is_empty() {
            shared.commit(&stop, assistant_message(&completion));
        }
        if completion.tool_calls.is_empty() {
            return shared.end_turn(&stop, status_of(&completion), None);
        }
        for call in &completion.tool_calls {
            let result = run_tool(&shared, &stop, call);
            if !shared.commit(&stop, tool_message_with_pictures(&call.id, &result.text, &result.pictures)) {
                return;
            }
        }
        add_steps(&shared, completion.tool_calls.len());
    }
    shared.emit_live(&stop, AgentEvent::notice(format!("Stopped after {MAX_STEPS} rounds of tool calls. Send a message to let it continue.")));
    shared.end_turn(&stop, TurnStatus::Completed, None);
}
