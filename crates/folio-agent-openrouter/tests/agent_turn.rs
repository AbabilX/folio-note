mod common;

use common::fake_server::{text_reply, tool_reply};
use common::{TEST_KEY, start, turn_end};
use folio_agent_protocol::{AccessMode, Agent, AgentEvent, PLAN_REASON, ToolStatus, TurnStatus};

#[test]
fn a_plain_answer_streams_and_reports_usage() {
    let harness = start(AccessMode::Manual, vec![text_reply("Hello")]);
    let ready = harness.until(|event| matches!(event, AgentEvent::SessionReady { .. }));
    let AgentEvent::SessionReady { session } = ready.last().unwrap() else { panic!() };
    assert_eq!(session.agent, "openrouter");
    assert_eq!(session.options[0].current, "anthropic/claude-sonnet-4.5");
    assert_eq!(session.access_modes.len(), 5);
    harness.agent.prompt("hi").unwrap();
    let events = harness.until_turn_ends();
    assert!(events.iter().any(|event| matches!(event, AgentEvent::MessageDelta { text, .. } if text == "Hello")));
    assert!(events.iter().any(|event| matches!(event, AgentEvent::Usage { usage } if usage.cost_usd == Some(0.001) && usage.context_size == Some(200000))));
    assert_eq!(turn_end(&events).status, TurnStatus::Completed);
    let request = &harness.server.chat_requests()[0];
    assert_eq!(request.auth, format!("Bearer {TEST_KEY}"));
    let body: serde_json::Value = serde_json::from_str(&request.body).unwrap();
    assert_eq!(body["model"], "anthropic/claude-sonnet-4.5");
    assert_eq!(body["messages"][0]["content"], "You help with notes");
    assert_eq!(body["tools"].as_array().unwrap().len(), 3);
}

#[test]
fn a_read_tool_runs_and_its_result_goes_back_to_the_model() {
    let harness = start(AccessMode::Manual, vec![tool_reply("c1", "read_page", r#"{"page_id":7}"#), text_reply("Done")]);
    harness.agent.prompt("read page 7").unwrap();
    let events = harness.until_turn_ends();
    let completed = events.iter().any(|event| matches!(event, AgentEvent::Tool { tool } if tool.status == ToolStatus::Completed && tool.folio_tool.as_deref() == Some("read_page")));
    assert!(completed, "{events:?}");
    assert_eq!(turn_end(&events).steps, 1);
    assert_eq!(harness.mcp_calls(), ["read_page"]);
    let second: serde_json::Value = serde_json::from_str(&harness.server.chat_requests()[1].body).unwrap();
    let messages = second["messages"].as_array().unwrap();
    let tool_message = messages.iter().find(|message| message["role"] == "tool").unwrap();
    assert_eq!(tool_message["tool_call_id"], "c1");
    assert!(tool_message["content"].as_str().unwrap().contains("read_page ran"));
}

#[test]
fn plan_mode_refuses_note_writes_without_running_them() {
    let harness = start(AccessMode::Plan, vec![tool_reply("c1", "edit_page", r#"{"page_id":7}"#), text_reply("Here is my plan")]);
    harness.agent.prompt("change page 7").unwrap();
    let events = harness.until_turn_ends();
    assert!(events.iter().any(|event| matches!(event, AgentEvent::PermissionAutoDenied { reason, .. } if reason == PLAN_REASON)));
    assert!(harness.mcp_calls().is_empty());
    let second = &harness.server.chat_requests()[1].body;
    assert!(second.contains("Plan mode is on"));
}

#[test]
fn plan_mode_still_refuses_a_tool_that_was_always_allowed_before() {
    let harness = start(AccessMode::Manual, vec![tool_reply("c1", "edit_page", "{}"), text_reply("ok"), tool_reply("c2", "edit_page", "{}"), text_reply("plan")]);
    harness.agent.prompt("edit").unwrap();
    let asked = harness.until(|event| matches!(event, AgentEvent::PermissionRequested { .. }));
    let AgentEvent::PermissionRequested { request } = asked.last().unwrap() else { panic!() };
    harness.agent.answer_permission(&request.request_id, "allow_always").unwrap();
    harness.until_turn_ends();
    harness.agent.set_access_mode(AccessMode::Plan).unwrap();
    harness.agent.prompt("edit again").unwrap();
    let events = harness.until_turn_ends();
    assert!(events.iter().any(|event| matches!(event, AgentEvent::PermissionAutoDenied { .. })));
    assert_eq!(harness.mcp_calls(), ["edit_page"]);
}

#[test]
fn manual_mode_asks_and_respects_the_answer() {
    let harness = start(AccessMode::Manual, vec![tool_reply("c1", "edit_page", "{}"), text_reply("ok"), tool_reply("c2", "trash_node", "{}"), text_reply("fine")]);
    harness.agent.prompt("edit").unwrap();
    let asked = harness.until(|event| matches!(event, AgentEvent::PermissionRequested { .. }));
    let AgentEvent::PermissionRequested { request } = asked.last().unwrap() else { panic!() };
    assert!(harness.agent.answer_permission(&request.request_id, "made_up").is_err());
    harness.agent.answer_permission(&request.request_id, "allow_once").unwrap();
    harness.until_turn_ends();
    assert_eq!(harness.mcp_calls(), ["edit_page"]);
    harness.agent.prompt("trash it").unwrap();
    let asked = harness.until(|event| matches!(event, AgentEvent::PermissionRequested { .. }));
    let AgentEvent::PermissionRequested { request } = asked.last().unwrap() else { panic!() };
    harness.agent.answer_permission(&request.request_id, "reject_once").unwrap();
    let events = harness.until_turn_ends();
    assert!(events.iter().any(|event| matches!(event, AgentEvent::Tool { tool } if tool.status == ToolStatus::Declined)));
    assert_eq!(harness.mcp_calls(), ["edit_page"]);
}

#[test]
fn bad_arguments_and_unknown_tools_are_told_to_the_model() {
    let harness = start(AccessMode::Bypass, vec![tool_reply("c1", "read_page", "{oops"), tool_reply("c2", "rm_rf", "{}"), text_reply("sorry")]);
    harness.agent.prompt("go").unwrap();
    let events = harness.until_turn_ends();
    assert_eq!(turn_end(&events).status, TurnStatus::Completed);
    assert!(harness.mcp_calls().is_empty());
    let requests = harness.server.chat_requests();
    assert!(requests[1].body.contains("not a valid JSON object"));
    assert!(requests[2].body.contains("There is no tool named rm_rf"));
}
