use crate::state::Shared;
use crate::stream::ToolCall;
use crate::tool_pictures::ToolOutput;
use crate::tools::{kind_of, shorten, tool_card};
use folio_agent_protocol::{AgentEvent, PermissionKind, PermissionOption, PermissionRequest, ToolCard, ToolDecision, ToolStatus, decide_tool};
use serde_json::Value;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc;
use std::time::Duration;

const DECLINED: &str = "The user declined this tool call. Ask them in the chat what they want instead.";

pub fn permission_options() -> Vec<PermissionOption> {
    vec![
        PermissionOption { id: "allow_once".into(), name: "Allow".into(), kind: PermissionKind::AllowOnce },
        PermissionOption { id: "allow_always".into(), name: "Always allow".into(), kind: PermissionKind::AllowAlways },
        PermissionOption { id: "reject_once".into(), name: "Deny".into(), kind: PermissionKind::RejectOnce },
    ]
}

fn parse_input(call: &ToolCall) -> Result<Value, String> {
    if call.arguments.trim().is_empty() {
        return Ok(Value::Object(Default::default()));
    }
    serde_json::from_str::<Value>(&call.arguments)
        .ok()
        .filter(Value::is_object)
        .ok_or_else(|| format!("The arguments for {} were not a valid JSON object. Call the tool again with valid JSON.", call.name))
}

fn finished(shared: &Shared, stop: &AtomicBool, mut card: ToolCard, status: ToolStatus, output: &str) {
    card.status = status;
    card.output = shorten(output);
    shared.emit_live(stop, AgentEvent::Tool { tool: card });
}

pub fn run_tool(shared: &Shared, stop: &AtomicBool, call: &ToolCall) -> ToolOutput {
    let Some(tool) = shared.mcp.find(&call.name).cloned() else {
        return format!("There is no tool named {}. Use one of the tools you were given.", call.name).into();
    };
    let kind = kind_of(&tool);
    let input = match parse_input(call) {
        Ok(input) => input,
        Err(problem) => {
            finished(shared, stop, tool_card(call, kind, None, ToolStatus::Failed), ToolStatus::Failed, &problem);
            return problem.into();
        }
    };
    let card = tool_card(call, kind, Some(input.clone()), ToolStatus::Pending);
    let decision = match decide_tool(shared.access.mode(), kind, Some(&call.name), Some(&input)) {
        ToolDecision::Ask if shared.state().always_allowed.contains(&call.name) => ToolDecision::Allow,
        decision => decision,
    };
    match decision {
        ToolDecision::Deny(reason) => {
            let mut tool = card;
            tool.status = ToolStatus::Declined;
            shared.emit_live(stop, AgentEvent::PermissionAutoDenied { tool, reason: reason.to_string() });
            return reason.to_string().into();
        }
        ToolDecision::Ask if !ask_user(shared, stop, &card) => {
            finished(shared, stop, card, ToolStatus::Declined, "");
            return DECLINED.to_string().into();
        }
        _ => {}
    }
    shared.emit_live(stop, AgentEvent::Tool { tool: ToolCard { status: ToolStatus::Running, ..card.clone() } });
    let takes_pictures = shared.provider.takes_tool_pictures(&shared.state().model);
    match shared.mcp.call(&call.name, input, takes_pictures) {
        Ok(output) => {
            finished(shared, stop, card, ToolStatus::Completed, &output.text);
            ToolOutput { text: shorten(&output.text), ..output }
        }
        Err(text) => {
            finished(shared, stop, card, ToolStatus::Failed, &text);
            shorten(&format!("The tool failed: {text}")).into()
        }
    }
}

fn ask_user(shared: &Shared, stop: &AtomicBool, card: &ToolCard) -> bool {
    let (sender, answers) = mpsc::channel();
    let request_id = {
        let mut state = shared.state();
        let request_id = state.next_id("or-permission");
        state.permissions.insert(request_id.clone(), sender);
        request_id
    };
    let request = PermissionRequest { request_id, tool: card.clone(), options: permission_options() };
    if !shared.emit_live(stop, AgentEvent::PermissionRequested { request }) {
        return false;
    }
    loop {
        if stop.load(Ordering::SeqCst) {
            return false;
        }
        match answers.recv_timeout(Duration::from_millis(200)) {
            Ok(answer) => return remember(shared, card, &answer),
            Err(mpsc::RecvTimeoutError::Timeout) => continue,
            Err(mpsc::RecvTimeoutError::Disconnected) => return false,
        }
    }
}

fn remember(shared: &Shared, card: &ToolCard, answer: &str) -> bool {
    if answer == "allow_always" {
        let mut state = shared.state();
        let name = card.folio_tool.clone().unwrap_or_default();
        state.always_allowed.insert(name.clone());
        if !state.session.always_allowed.contains(&name) {
            state.session.always_allowed.push(name);
        }
        (shared.sink)(AgentEvent::SessionUpdated { session: state.session.clone() });
    }
    answer.starts_with("allow")
}
