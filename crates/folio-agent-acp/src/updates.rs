use crate::options;
use crate::state::State;
use crate::tool_map::{block_text, merge};
use folio_agent_protocol::{AgentEvent, PlanStatus, PlanStep, SlashCommand, ToolCard, Usage};
use serde_json::Value;

pub fn read_update(state: &mut State, update: &Value) -> Vec<AgentEvent> {
    match update["sessionUpdate"].as_str().unwrap_or("") {
        "agent_message_chunk" => text_chunk(state, update, false),
        "agent_thought_chunk" => text_chunk(state, update, true),
        "tool_call" | "tool_call_update" => tool_event(state, update),
        "plan" => plan_event(state, update),
        "usage_update" => usage_event(update),
        "config_option_update" => {
            state.apply_options(options::parse(update));
            vec![AgentEvent::SessionUpdated { session: state.session.clone() }]
        }
        "current_mode_update" => mode_event(state, update),
        "available_commands_update" => commands_event(state, update),
        _ => Vec::new(),
    }
}

fn text_chunk(state: &mut State, update: &Value, thought: bool) -> Vec<AgentEvent> {
    let Some(turn) = state.turn.as_mut().filter(|turn| !turn.cancelled) else { return Vec::new() };
    let Some(text) = block_text(&update["content"]) else { return Vec::new() };
    let (item_id, _) = turn.text_item(thought);
    if thought {
        vec![AgentEvent::ThoughtDelta { item_id, text }]
    } else {
        vec![AgentEvent::MessageDelta { item_id, text }]
    }
}

fn is_question_tool(update: &Value, card: &ToolCard) -> bool {
    let name = update["name"].as_str().unwrap_or("");
    if matches!(name, "ask_question" | "AskUserQuestion") {
        return true;
    }
    let title = update["title"].as_str().unwrap_or(card.title.as_str());
    matches!(title, "Run ask_question" | "ask_question" | "AskUserQuestion")
}

fn tool_event(state: &mut State, update: &Value) -> Vec<AgentEvent> {
    let Some(id) = update["toolCallId"].as_str() else { return Vec::new() };
    let Some(turn) = state.turn.as_mut() else { return Vec::new() };
    turn.close_text();
    if state.suppressed_tools.contains(id) {
        return Vec::new();
    }
    let existing = state.tools.get(id);
    if is_question_tool(update, existing.unwrap_or(&ToolCard::default())) {
        // Rendered interactively via elicitation/create (QuestionCard); suppress noisy raw wrench rows.
        state.suppressed_tools.insert(id.to_string());
        return Vec::new();
    }
    let card = state.tools.entry(id.to_string()).or_insert_with(|| {
        turn.steps += 1;
        ToolCard { id: id.to_string(), ..ToolCard::default() }
    });
    merge(card, update);
    vec![AgentEvent::Tool { tool: card.clone() }]
}

fn plan_event(state: &State, update: &Value) -> Vec<AgentEvent> {
    if state.turn.is_none() {
        return Vec::new();
    }
    let steps = update["entries"]
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(|entry| {
            let status = match entry["status"].as_str() {
                Some("completed") => PlanStatus::Completed,
                Some("in_progress") => PlanStatus::InProgress,
                _ => PlanStatus::Pending,
            };
            Some(PlanStep { text: entry["content"].as_str()?.to_string(), status })
        })
        .collect();
    vec![AgentEvent::Plan { steps }]
}

fn usage_event(update: &Value) -> Vec<AgentEvent> {
    let usage = Usage {
        context_used: update["used"].as_u64(),
        context_size: update["size"].as_u64(),
        cost_usd: update.pointer("/cost/amount").and_then(Value::as_f64),
        ..Usage::default()
    };
    vec![AgentEvent::Usage { usage }]
}

fn mode_event(state: &mut State, update: &Value) -> Vec<AgentEvent> {
    let Some(mode) = update["currentModeId"].as_str() else { return Vec::new() };
    let id = state.session.options.iter().find(|option| option.category == folio_agent_protocol::OptionCategory::Mode).map(|option| option.id.clone());
    let Some(id) = id else { return Vec::new() };
    state.session = std::mem::take(&mut state.session).with_current(&id, mode);
    vec![AgentEvent::SessionUpdated { session: state.session.clone() }]
}

fn commands_event(state: &mut State, update: &Value) -> Vec<AgentEvent> {
    state.session.commands = update["availableCommands"]
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(|command| {
            Some(SlashCommand {
                name: command["name"].as_str()?.trim_start_matches('/').to_string(),
                description: command["description"].as_str().unwrap_or("").to_string(),
            })
        })
        .collect();
    vec![AgentEvent::SessionUpdated { session: state.session.clone() }]
}

pub fn usage_from_prompt(result: &Value) -> Option<AgentEvent> {
    let usage = result.get("usage")?;
    let read = |key: &str| usage[key].as_u64();
    Some(AgentEvent::Usage {
        usage: Usage {
            input_tokens: read("inputTokens"),
            output_tokens: read("outputTokens"),
            ..Usage::default()
        },
    })
}

