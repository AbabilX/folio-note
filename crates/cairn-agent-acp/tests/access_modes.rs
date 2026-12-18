mod common;
use cairn_agent_protocol::{AUTO_BLOCKED_REASON, AccessMode, Agent, AgentEvent, PLAN_REASON};
use common::{start, text_of};

#[test]
fn plan_mode_sets_the_agent_mode_and_denies_cairn_writes() {
    let harness = start(AccessMode::Plan, vec![]);
    assert_eq!(harness.client.session().option("mode").unwrap().current, "plan");
    assert_eq!(harness.client.session().access_mode, AccessMode::Plan);
    harness.client.prompt("write").unwrap();
    let events = harness.turn();
    assert!(!events.iter().any(|e| matches!(e, AgentEvent::PermissionRequested { .. })));
    assert!(events.iter().any(|e| matches!(e, AgentEvent::PermissionAutoDenied { tool, reason } if tool.cairn_tool.as_deref() == Some("edit_page") && reason == PLAN_REASON)));
    assert!(text_of(&events).contains("permission:no"));
    harness.client.prompt("mcp_write").unwrap();
    assert!(text_of(&harness.turn()).contains("permission:no"), "wrapped MCP writes are denied too");
    let session = harness.client.set_access_mode(AccessMode::Manual).unwrap();
    assert_eq!((session.access_mode, session.option("mode").unwrap().current.as_str()), (AccessMode::Manual, "default"));
    harness.client.prompt("write").unwrap();
    let asked = harness.until(|event| matches!(event, AgentEvent::PermissionRequested { .. }));
    assert!(matches!(asked.last(), Some(AgentEvent::PermissionRequested { .. })), "manual asks before a write");
}

#[test]
fn auto_mode_allows_note_writes_and_blocks_commands() {
    let harness = start(AccessMode::Manual, vec![]);
    let session = harness.client.set_access_mode(AccessMode::Auto).unwrap();
    assert_eq!(session.option("mode").unwrap().current, "auto");
    harness.client.prompt("write").unwrap();
    let events = harness.turn();
    assert!(!events.iter().any(|e| matches!(e, AgentEvent::PermissionRequested { .. })));
    assert!(text_of(&events).contains("permission:yes"));
    harness.client.prompt("shell").unwrap();
    let events = harness.turn();
    assert!(events.iter().any(|e| matches!(e, AgentEvent::PermissionAutoDenied { reason, .. } if reason == AUTO_BLOCKED_REASON)));
    assert!(text_of(&events).contains("permission:no"));
}

#[test]
fn accept_edits_allows_note_deletes_and_asks_before_commands() {
    let harness = start(AccessMode::AcceptEdits, vec![]);
    assert_eq!(harness.client.session().option("mode").unwrap().current, "accept-edits");
    harness.client.prompt("trash").unwrap();
    assert!(text_of(&harness.turn()).contains("permission:yes"));
    harness.client.prompt("shell").unwrap();
    let asked = harness.until(|event| matches!(event, AgentEvent::PermissionRequested { .. }));
    let AgentEvent::PermissionRequested { request } = asked.last().unwrap() else { panic!() };
    harness.client.answer_permission(&request.request_id, "no").unwrap();
    assert!(text_of(&harness.turn()).contains("permission:no"));
}

#[test]
fn a_mode_the_agent_lacks_is_refused_and_falls_back_at_start() {
    let harness = start(AccessMode::Bypass, vec![]);
    assert_eq!(harness.client.session().access_mode, AccessMode::Manual);
    assert_eq!(harness.access.mode(), AccessMode::Manual);
    let error = harness.client.set_access_mode(AccessMode::Bypass).unwrap_err();
    assert_eq!(error, "Not supported by Fake agent");
    assert_eq!(harness.access.mode(), AccessMode::Manual);
}

#[test]
fn the_agent_leaving_plan_mode_moves_cairn_to_manual() {
    let harness = start(AccessMode::Plan, vec![]);
    harness.client.prompt("leave_plan").unwrap();
    let events = harness.turn();
    assert!(events.iter().any(|e| matches!(e, AgentEvent::SessionUpdated { session } if session.access_mode == AccessMode::Manual)));
    assert_eq!(harness.access.mode(), AccessMode::Manual);
}

