use crate::state::{PendingKind, PendingPermission, State};
use crate::tool_map::merge;
use crate::tool_names::{is_safe_folio_lookup, names_of};
use folio_agent_protocol::{
    AccessMode, AgentEvent, PermissionKind, PermissionOption, PermissionRequest, ToolCard, ToolDecision, ToolStatus, folio_tool_name, decide_tool,
};
use serde_json::{Value, json};

pub enum PermissionStep {
    Reply(Value),
    Ask(AgentEvent),
    Deny { reply: Value, event: AgentEvent },
}

fn allow_once(options: &[Value]) -> Option<Value> {
    let pick = ["allow_once", "allow_always"]
        .iter()
        .find_map(|kind| options.iter().find(|option| option["kind"] == *kind));
    let id = pick.and_then(|option| option["optionId"].as_str())?;
    Some(json!({ "outcome": { "outcome": "selected", "optionId": id } }))
}

fn decision_for(mode: AccessMode, tool: &ToolCard, call: &Value) -> ToolDecision {
    if is_safe_folio_lookup(call) {
        return ToolDecision::Allow;
    }
    let named = names_of(call).iter().find_map(|name| folio_tool_name(name)).map(str::to_string);
    let folio_tool = tool.folio_tool.clone().or(named);
    decide_tool(mode, &tool.kind, folio_tool.as_deref(), tool.input.as_ref())
}

pub fn decide(state: &mut State, mode: AccessMode, rpc_id: Value, params: &Value) -> PermissionStep {
    let call = &params["toolCall"];
    let options = params["options"].as_array().cloned().unwrap_or_default();
    let busy = state.turn.as_ref().is_some_and(|turn| !turn.cancelled);
    if !busy {
        return PermissionStep::Reply(cancelled());
    }
    let mut tool = known_card(state, call);
    merge(&mut tool, call);
    match decision_for(mode, &tool, call) {
        ToolDecision::Deny(reason) => {
            tool.status = ToolStatus::Declined;
            let event = AgentEvent::PermissionAutoDenied { tool, reason: reason.to_string() };
            return PermissionStep::Deny { reply: reject(&options), event };
        }
        ToolDecision::Allow => {
            if let Some(reply) = allow_once(&options) {
                return PermissionStep::Reply(reply);
            }
        }
        ToolDecision::Ask => {}
    }
    let request_id = state.next_permission_id();
    let choices = options.iter().filter_map(option_of).collect();
    state.permissions.insert(request_id.clone(), PendingPermission { rpc_id, kind: PendingKind::Permission { options } });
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
    match &pending.kind {
        PendingKind::Elicitation { fields } => crate::elicitation::answer(fields, option_id),
        PendingKind::Permission { options } => {
            let known = options.iter().any(|option| option["optionId"] == option_id);
            if !known {
                return Err("That choice is not one the agent offered".into());
            }
            Ok(json!({ "outcome": { "outcome": "selected", "optionId": option_id } }))
        }
    }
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
