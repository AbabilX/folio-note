use folio_agent_protocol::*;
use serde_json::{Value, json};

fn round_trip(event: AgentEvent) -> Value {
    let text = serde_json::to_string(&event).unwrap();
    let back: AgentEvent = serde_json::from_str(&text).unwrap();
    assert_eq!(back, event);
    serde_json::from_str(&text).unwrap()
}

fn sample_session() -> SessionInfo {
    SessionInfo {
        agent: "gemini".into(),
        session_id: Some("s1".into()),
        options: vec![AgentOption {
            id: "model".into(),
            name: "Model".into(),
            description: String::new(),
            category: OptionCategory::Model,
            current: "flash".into(),
            values: vec![OptionValue { id: "flash".into(), name: "Flash".into(), description: String::new() }],
        }],
        auth_methods: vec![AuthMethod { id: "key".into(), name: "API key".into(), description: String::new() }],
        commands: vec![SlashCommand { name: "compact".into(), description: "Compact".into() }],
        needs_sign_in: false,
        prompt_support: PromptSupport { images: true, pdfs: false },
        access_mode: AccessMode::Plan,
        access_modes: vec![AccessMode::Manual, AccessMode::Plan],
        always_allowed: vec![],
    }
}

#[test]
fn session_events_keep_their_shape() {
    let value = round_trip(AgentEvent::SessionReady { session: sample_session() });
    assert_eq!(value["type"], "session_ready");
    assert_eq!(value["session"]["options"][0]["category"], "model");
    assert_eq!(value["session"]["options"][0]["values"][0]["id"], "flash");
    assert_eq!(value["session"]["access_mode"], "plan");
    assert_eq!(value["session"]["access_modes"], json!(["manual", "plan"]));
    let old: SessionInfo = serde_json::from_value(json!({ "agent": "claude" })).unwrap();
    assert_eq!(old.access_mode, AccessMode::Manual);
    assert!(old.access_modes.is_empty());
    round_trip(AgentEvent::SessionStarted { session_id: "s2".into() });
    round_trip(AgentEvent::TurnStarted);
}

#[test]
fn streaming_and_tool_events_keep_their_shape() {
    let value = round_trip(AgentEvent::MessageDelta { item_id: "m1".into(), text: "হ্যালো".into() });
    assert_eq!(value, json!({ "type": "message_delta", "item_id": "m1", "text": "হ্যালো" }));
    round_trip(AgentEvent::ThoughtDelta { item_id: "t1".into(), text: "hmm".into() });
    let tool = ToolCard {
        id: "c1".into(),
        title: "read_page".into(),
        kind: "read".into(),
        status: ToolStatus::Completed,
        input: Some(json!({ "id": 3 })),
        output: "body".into(),
        folio_tool: Some("read_page".into()),
    };
    let value = round_trip(AgentEvent::Tool { tool: tool.clone() });
    assert_eq!(value["tool"]["status"], "completed");
    let options = vec![PermissionOption { id: "a".into(), name: "Allow".into(), kind: PermissionKind::AllowOnce }];
    let request = PermissionRequest { request_id: "p1".into(), tool: tool.clone(), options };
    let value = round_trip(AgentEvent::PermissionRequested { request });
    assert_eq!(value["request"]["options"][0]["kind"], "allow_once");
    round_trip(AgentEvent::PermissionAutoDenied { tool, reason: PLAN_REASON.into() });
    round_trip(AgentEvent::Plan { steps: vec![PlanStep { text: "x".into(), status: PlanStatus::InProgress }] });
}

#[test]
fn turn_and_setup_events_keep_their_shape() {
    let end = TurnEnd { status: TurnStatus::Cancelled, message: None, seconds: 3, steps: 2 };
    let value = round_trip(AgentEvent::TurnEnded { end });
    assert_eq!(value["end"]["status"], "cancelled");
    assert!(value["end"].get("message").is_none());
    round_trip(AgentEvent::Usage { usage: Usage { context_used: Some(10), context_size: Some(100), ..Usage::default() } });
    let value = round_trip(AgentEvent::SetupNeeded { issue: SetupIssue::new(SetupKind::SignIn, "Sign in") });
    assert_eq!(value["issue"]["kind"], "sign_in");
    round_trip(AgentEvent::Exited { reason: Some("bye".into()) });
    round_trip(AgentEvent::notice("hi"));
    let value = round_trip(AgentEvent::Compacted);
    assert_eq!(value, json!({ "type": "compacted" }));
}

#[test]
fn unknown_setup_kind_and_option_category_read_as_other() {
    let issue: SetupIssue = serde_json::from_value(json!({ "kind": "brand_new", "message": "m" })).unwrap();
    assert_eq!(issue.kind, SetupKind::Other);
    let category: OptionCategory = serde_json::from_value(json!("speed")).unwrap();
    assert_eq!(category, OptionCategory::Other);
}

#[test]
fn helper_commands_keep_their_shape() {
    let start = HelperCommand::Start(HelperStart {
        cwd: "/w".into(),
        claude_path: "/bin/claude".into(),
        resume: None,
        fork_at: None,
        mcp_servers: vec![McpServer { name: "folio".into(), command: "/bin/folio-mcp".into(), args: vec!["--data-dir".into(), "/d".into()] }],
        system_prompt: "be nice".into(),
        access_mode: AccessMode::AcceptEdits,
    });
    for command in [
        start,
        HelperCommand::Prompt { text: "hi".into(), attachments: vec![] },
        HelperCommand::Cancel,
        HelperCommand::SetOption { option_id: "model".into(), value: "haiku".into() },
        HelperCommand::AnswerPermission { request_id: "r".into(), option_id: "allow_once".into() },
        HelperCommand::SetAccessMode { mode: AccessMode::Bypass },
        HelperCommand::ResetAllowed,
        HelperCommand::Shutdown,
    ] {
        let text = serde_json::to_string(&command).unwrap();
        assert_eq!(serde_json::from_str::<HelperCommand>(&text).unwrap(), command);
    }
    let value = serde_json::to_value(HelperCommand::SetAccessMode { mode: AccessMode::AcceptEdits }).unwrap();
    assert_eq!(value, json!({ "type": "set_access_mode", "mode": "accept_edits" }));
    let value = serde_json::to_value(HelperCommand::Prompt { text: "x".into(), attachments: vec![] }).unwrap();
    assert_eq!(value, json!({ "type": "prompt", "text": "x" }));
    assert_eq!(serde_json::to_value(HelperCommand::ResetAllowed).unwrap(), json!({ "type": "reset_allowed" }));
}

#[test]
fn a_session_lists_the_tools_always_allowed_in_this_chat() {
    let session: SessionInfo = serde_json::from_value(json!({ "agent": "claude", "always_allowed": ["mcp__folio__insert_lines"] })).unwrap();
    assert_eq!(session.always_allowed, vec!["mcp__folio__insert_lines".to_string()]);
    let old: SessionInfo = serde_json::from_value(json!({ "agent": "claude" })).unwrap();
    assert!(old.always_allowed.is_empty());
}

#[test]
fn a_tool_card_with_the_old_cairn_tool_field_still_reads() {
    let card: ToolCard = serde_json::from_value(json!({ "id": "t", "title": "read page", "kind": "read", "status": "completed", "cairn_tool": "read_page" })).unwrap();
    assert_eq!(card.folio_tool.as_deref(), Some("read_page"));
}
