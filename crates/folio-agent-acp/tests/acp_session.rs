mod common;
use folio_agent_protocol::{AccessMode, Agent, AgentEvent, OptionCategory, PlanStatus, ToolStatus, TurnStatus};
use common::{start, start_with_auth, text_of};

#[test]
fn starts_with_options_from_config_options() {
    let harness = start(AccessMode::Manual, vec![]);
    let ready = harness.until(|event| matches!(event, AgentEvent::SessionReady { .. }));
    let AgentEvent::SessionReady { session } = ready.last().unwrap() else { panic!() };
    assert_eq!(session.session_id.as_deref(), Some("fake-1"));
    let model = session.option("model").unwrap();
    assert_eq!((model.category, model.current.as_str(), model.values.len()), (OptionCategory::Model, "fast", 2));
    let mode = session.option("mode").unwrap();
    assert_eq!(mode.values.iter().map(|value| value.id.as_str()).collect::<Vec<_>>(), ["default", "accept-edits", "auto", "plan"]);
    assert_eq!(session.access_mode, AccessMode::Manual);
    assert_eq!(session.access_modes, [AccessMode::Auto, AccessMode::Manual, AccessMode::AcceptEdits, AccessMode::Plan]);
    assert_eq!(session.auth_methods[0].id, "key");
}

#[test]
fn a_prompt_streams_text_thoughts_tools_plan_and_ends() {
    let harness = start(AccessMode::Manual, vec![]);
    harness.client.prompt("hello").unwrap();
    let events = harness.turn();
    assert!(matches!(events.iter().find(|e| !matches!(e, AgentEvent::SessionReady { .. } | AgentEvent::SessionUpdated { .. })), Some(AgentEvent::TurnStarted)));
    let text = text_of(&events);
    assert!(text.starts_with("mcp:folio system:yes Hi there"), "{text}");
    assert!(events.iter().any(|e| matches!(e, AgentEvent::ThoughtDelta { text, .. } if text == "thinking")));
    let tool = events.iter().rev().find_map(|e| match e { AgentEvent::Tool { tool } => Some(tool), _ => None }).unwrap();
    assert_eq!((tool.status, tool.output.as_str(), tool.folio_tool.as_deref()), (ToolStatus::Completed, "page body", Some("read_page")));
    assert!(events.iter().any(|e| matches!(e, AgentEvent::Plan { steps } if steps[0].status == PlanStatus::Completed)));
    let item_ids: std::collections::HashSet<_> = events.iter().filter_map(|e| match e { AgentEvent::MessageDelta { item_id, .. } => Some(item_id.clone()), _ => None }).collect();
    assert_eq!(item_ids.len(), 2, "text after a tool is a new message item");
    let AgentEvent::TurnEnded { end } = events.last().unwrap() else { panic!() };
    assert_eq!((end.status, end.steps), (TurnStatus::Completed, 1));
    harness.client.prompt("again").unwrap();
    assert!(text_of(&harness.turn()).contains("system:no"), "the system prompt goes only with the first message");
}

#[test]
fn set_option_updates_the_session() {
    let harness = start(AccessMode::Manual, vec![]);
    let session = harness.client.set_option("model", "smart").unwrap();
    assert_eq!(session.option("model").unwrap().current, "smart");
    assert!(harness.client.set_option("model", "nope").is_err());
    assert!(harness.client.set_option("speed", "x").is_err());
}

#[test]
fn permissions_go_to_the_user_and_back() {
    let harness = start(AccessMode::Manual, vec![]);
    harness.client.prompt("shell").unwrap();
    let asked = harness.until(|event| matches!(event, AgentEvent::PermissionRequested { .. }));
    let AgentEvent::PermissionRequested { request } = asked.last().unwrap() else { panic!() };
    assert_eq!(request.options.len(), 2);
    assert!(harness.client.answer_permission(&request.request_id, "made-up").is_err());
    harness.client.answer_permission(&request.request_id, "yes").unwrap();
    assert!(text_of(&harness.turn()).contains("permission:yes"));
}

#[test]
fn wrapped_agy_mcp_reads_are_allowed_in_every_mode() {
    let harness = start(AccessMode::Manual, vec![]);
    harness.client.prompt("mcp_read").unwrap();
    let read_events = harness.turn();
    assert!(!read_events.iter().any(|e| matches!(e, AgentEvent::PermissionRequested { .. })));
    assert!(text_of(&read_events).contains("permission:yes"));
}

#[test]
fn cancel_ends_the_turn_and_withdraws_permissions() {
    let harness = start(AccessMode::Manual, vec![]);
    harness.client.prompt("wait").unwrap();
    harness.until(|event| matches!(event, AgentEvent::TurnStarted));
    assert!(harness.client.prompt("hello").is_err(), "one turn at a time");
    harness.client.cancel().unwrap();
    let AgentEvent::TurnEnded { end } = harness.turn().pop().unwrap() else { panic!() };
    assert_eq!(end.status, TurnStatus::Cancelled);
    harness.client.prompt("shell").unwrap();
    harness.until(|event| matches!(event, AgentEvent::PermissionRequested { .. }));
    harness.client.cancel().unwrap();
    let events = harness.turn();
    assert!(text_of(&events).is_empty(), "nothing streams after Stop");
    assert!(matches!(events.last(), Some(AgentEvent::TurnEnded { end }) if end.status == TurnStatus::Cancelled));
}

#[test]
fn sign_in_is_asked_for_then_authenticate_opens_the_session() {
    let harness = start(AccessMode::Manual, vec![("FAKE_ACP_NEEDS_AUTH".into(), "1".into())]);
    let events = harness.until(|event| matches!(event, AgentEvent::SessionReady { .. }));
    assert!(events.iter().any(|e| matches!(e, AgentEvent::SetupNeeded { .. })));
    assert!(harness.client.session().needs_sign_in);
    assert!(harness.client.authenticate("other").is_err());
    let session = harness.client.authenticate("key").unwrap();
    assert_eq!(session.session_id.as_deref(), Some("fake-1"));
    assert!(!session.needs_sign_in);
}

#[test]
fn initial_auth_method_auto_authenticates_or_falls_back_cleanly() {
    let ok = start_with_auth(AccessMode::Manual, vec![("FAKE_ACP_NEEDS_AUTH".into(), "1".into())], Some("key".into()));
    ok.until(|event| matches!(event, AgentEvent::SessionReady { .. }));
    assert!(!ok.client.session().needs_sign_in);
    assert_eq!(ok.client.session().session_id.as_deref(), Some("fake-1"));

    let failed = start_with_auth(
        AccessMode::Manual,
        vec![("FAKE_ACP_NEEDS_AUTH".into(), "1".into()), ("FAKE_ACP_FAIL_AUTH".into(), "1".into())],
        Some("key".into()),
    );
    let events = failed.until(|event| matches!(event, AgentEvent::SessionReady { .. }));
    assert!(failed.client.session().needs_sign_in);
    assert!(events.iter().any(|e| matches!(e, AgentEvent::SetupNeeded { issue } if issue.message.contains("Personal Google accounts"))));
}

#[test]
fn shutdown_reports_the_exit() {
    let harness = start(AccessMode::Manual, vec![]);
    harness.client.shutdown();
    harness.until(|event| matches!(event, AgentEvent::Exited { .. }));
}

#[test]
fn attachments_follow_the_prompt_capabilities() {
    use folio_agent_protocol::{Attachment, AttachmentKind};
    let harness = start(AccessMode::Manual, vec![]);
    let ready = harness.until(|event| matches!(event, AgentEvent::SessionReady { .. }));
    let AgentEvent::SessionReady { session } = ready.last().unwrap() else { panic!() };
    assert!(session.prompt_support.images && !session.prompt_support.pdfs);
    let png = Attachment { kind: AttachmentKind::Image, name: "a.png".into(), media_type: "image/png".into(), data: "iVBORw0KGgoAAAAN".into() };
    let pdf = Attachment { kind: AttachmentKind::Pdf, name: "b.pdf".into(), media_type: "application/pdf".into(), data: "JVBERi0xLjQK".into() };
    let paste = Attachment { kind: AttachmentKind::Text, name: "Pasted text".into(), media_type: "text/plain".into(), data: "log line".into() };
    assert!(harness.client.prompt_with("blocks", &[pdf]).unwrap_err().contains("PDF"));
    harness.client.prompt_with("blocks", &[png, paste]).unwrap();
    assert!(text_of(&harness.turn()).contains("blocks:text,image,text,text"));
}

#[test]
fn slash_commands_go_alone_and_the_system_prompt_waits_for_the_next_message() {
    let harness = start(AccessMode::Manual, vec![]);
    harness.client.prompt("/compact").unwrap();
    assert!(text_of(&harness.turn()).contains("system:no"), "a slash command must stay the first text the agent sees");
    harness.client.prompt("hello").unwrap();
    assert!(text_of(&harness.turn()).contains("system:yes"));
}

#[test]
fn elicitation_questions_bridge_to_question_card_and_suppress_raw_tool_rows() {
    let harness = start(AccessMode::Auto, vec![]);
    harness.client.prompt("ask").unwrap();
    let seen = harness.until(|event| matches!(event, AgentEvent::PermissionRequested { .. }));
    assert!(!seen.iter().any(|event| matches!(event, AgentEvent::Tool { .. })), "raw Run ask_question row must be suppressed");
    let AgentEvent::PermissionRequested { request } = seen.last().unwrap() else { panic!() };
    assert_eq!(request.tool.title, "AskUserQuestion");
    let payload = serde_json::json!({
        "answers": { "Pick mode": "Fast", "Targets": "Web, Mobile" },
        "selections": {
            "Pick mode": { "labels": ["Fast"] },
            "Targets": { "labels": ["Web"], "other": "Mobile" }
        }
    })
    .to_string();
    harness.client.answer_permission(&request.request_id, &payload).unwrap();
    let rest = harness.turn();
    assert!(!rest.iter().any(|event| matches!(event, AgentEvent::Tool { .. })), "follow-up tool_call_update must also stay suppressed");
    let reply = text_of(&rest);
    assert!(reply.contains(r#""action":"accept""#), "{reply}");
    assert!(reply.contains(r#""q1":"2""#), "{reply}");
    assert!(reply.contains(r#""q2":["1"]"#), "{reply}");
    assert!(reply.contains(r#""q2_other":"Mobile""#), "{reply}");
}
