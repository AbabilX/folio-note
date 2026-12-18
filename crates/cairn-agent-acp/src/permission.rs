use crate::state::{PendingPermission, State};
use crate::tool_map::merge;
use crate::tool_names::{is_safe_cairn_lookup, names_of};
use cairn_agent_protocol::{
    AgentEvent, CAIRN_READ_TOOLS, NotesAccess, OptionCategory, PermissionKind, PermissionOption, PermissionRequest, ToolCard, ToolStatus,
    is_auto_safe_cairn_call,
};
use serde_json::{Value, json};

pub enum PermissionStep {
    Reply(Value),
    Ask(AgentEvent),
    Deny { reply: Value, event: AgentEvent },
}

fn is_auto_mode(state: &State) -> bool {
    let Some(mode) = state.session.options.iter().find(|option| option.category == OptionCategory::Mode) else {
        return false;
    };
    let lower = mode.current.to_ascii_lowercase();
    lower == "acceptedits" || lower == "autoedit" || lower == "auto_edit" || lower == "auto" || lower == "yolo" || lower.contains("accept")
}

fn allow_once(options: &[Value]) -> Option<Value> {
    let pick = ["allow_once", "allow_always"]
        .iter()
        .find_map(|kind| options.iter().find(|option| option["kind"] == *kind));
    let id = pick.and_then(|option| option["optionId"].as_str())?;
    Some(json!({ "outcome": { "outcome": "selected", "optionId": id } }))
}

pub fn decide(state: &mut State, access: &NotesAccess, rpc_id: Value, params: &Value) -> PermissionStep {
    let call = &params["toolCall"];
    let options = params["options"].as_array().cloned().unwrap_or_default();
    let busy = state.turn.as_ref().is_some_and(|turn| !turn.cancelled);
    if !busy {
        return PermissionStep::Reply(cancelled());
    }
    let mut tool = known_card(state, call);
    merge(&mut tool, call);
    let names = names_of(call);
    if let Some(reason) = access.denial(names.iter().map(String::as_str)) {
        tool.status = ToolStatus::Declined;
        let event = AgentEvent::PermissionAutoDenied { tool, reason: reason.to_string() };
        return PermissionStep::Deny { reply: reject(&options), event };
    }
    let is_cairn_read = tool.cairn_tool.as_deref().is_some_and(|name| CAIRN_READ_TOOLS.contains(&name));
    if is_cairn_read
        || is_safe_cairn_lookup(call)
        || (access.allows_writes() && is_auto_mode(state) && is_auto_safe_cairn_call(tool.cairn_tool.as_deref(), tool.input.as_ref()))
    {
        if let Some(reply) = allow_once(&options) {
            return PermissionStep::Reply(reply);
        }
    }
    let request_id = state.next_permission_id();
    let choices = options.iter().filter_map(option_of).collect();
    state.permissions.insert(request_id.clone(), PendingPermission { rpc_id, options });
    PermissionStep::Ask(AgentEvent::PermissionRequested { request: PermissionRequest { request_id, tool, options: choices } })
}

fn known_card(state: &State, call: &Value) -> ToolCard {
    let id = call["toolCallId"].as_str().unwrap_or("permission");
    state.tools.get(id).cloned().unwrap_or_else(|| ToolCard { id: id.to_string(), ..ToolCard::default() })
}

fn option_of(option: &Value) -> Option<PermissionOption> {
    Some(PermissionOption {
        id: option["optionId"].as_str()?.to_string(),
        name: option["name"].as_str().unwrap_or("").to_string(),
        kind: PermissionKind::from_acp(option["kind"].as_str()?)?,
    })
}

pub fn answer(pending: &PendingPermission, option_id: &str) -> Result<Value, String> {
    let known = pending.options.iter().any(|option| option["optionId"] == option_id);
    if !known {
        return Err("That choice is not one the agent offered".into());
    }
    Ok(json!({ "outcome": { "outcome": "selected", "optionId": option_id } }))
}

pub fn reject(options: &[Value]) -> Value {
    let pick = ["reject_once", "reject_always"].iter().find_map(|kind| options.iter().find(|option| option["kind"] == *kind));
    match pick.and_then(|option| option["optionId"].as_str()) {
        Some(id) => json!({ "outcome": { "outcome": "selected", "optionId": id } }),
        None => cancelled(),
    }
}

pub fn cancelled() -> Value {
    json!({ "outcome": { "outcome": "cancelled" } })
}
