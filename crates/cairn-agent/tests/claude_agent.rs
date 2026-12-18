use cairn_agent::{ClaudeAgent, SessionRequest};
use cairn_agent_protocol::{Agent, AgentEvent, NotesAccess, TurnStatus};
use std::sync::{Arc, mpsc};
use std::time::Duration;

fn start(allow_writes: bool) -> (ClaudeAgent, mpsc::Receiver<AgentEvent>) {
    let work_dir = std::env::temp_dir().join(format!("cairn-claude-test-{}", std::process::id()));
    std::fs::create_dir_all(&work_dir).unwrap();
    let request = SessionRequest {
        agent_id: "claude".into(),
        data_dir: "/data".into(),
        work_dir,
        mcp_path: "/bin/cairn-mcp".into(),
        secrets_dir: "/nowhere".into(),
        resume: Some("old-session".into()),
        notes_access: NotesAccess::new(allow_writes),
    };
    let (sender, events) = mpsc::channel();
    let program = env!("CARGO_BIN_EXE_cairn-fake-claude-helper").into();
    let agent = ClaudeAgent::start_with(program, vec![], &request, "/bin/claude".as_ref(), vec![], Arc::new(move |event| drop(sender.send(event)))).unwrap();
    (agent, events)
}

fn until(events: &mpsc::Receiver<AgentEvent>, done: impl Fn(&AgentEvent) -> bool) -> Vec<AgentEvent> {
    let mut seen = Vec::new();
    loop {
        let event = events.recv_timeout(Duration::from_secs(10)).unwrap_or_else(|_| panic!("stuck after {seen:?}"));
        let finished = done(&event);
        seen.push(event);
        if finished {
            return seen;
        }
    }
}

fn ended(event: &AgentEvent) -> bool {
    matches!(event, AgentEvent::TurnEnded { .. })
}

fn text(events: &[AgentEvent]) -> String {
    events.iter().filter_map(|event| if let AgentEvent::MessageDelta { text, .. } = event { Some(text.as_str()) } else { None }).collect()
}

#[test]
fn start_hands_over_cairn_mcp_resume_and_options() {
    let (agent, _events) = start(false);
    let session = agent.session();
    assert_eq!(session.session_id.as_deref(), Some("old-session"));
    assert_eq!(session.commands[0].name, "cairn");
    assert_eq!(session.commands[0].description, "--data-dir /data");
    assert_eq!(agent.set_option("model", "haiku").unwrap().option("model").unwrap().current, "haiku");
    assert!(agent.set_option("model", "gpt").is_err());
}

#[test]
fn a_turn_streams_and_records_the_new_session_id() {
    let (agent, events) = start(false);
    agent.prompt("hi").unwrap();
    let seen = until(&events, ended);
    assert_eq!(text(&seen), "hello writes=false");
    assert_eq!(agent.session().session_id.as_deref(), Some("claude-session-1"));
    agent.set_notes_writes(true).unwrap();
    agent.prompt("hi").unwrap();
    assert_eq!(text(&until(&events, ended)), "hello writes=true");
}

#[test]
fn cairn_writes_are_denied_while_the_switch_is_off() {
    let (agent, events) = start(false);
    agent.prompt("write").unwrap();
    let seen = until(&events, ended);
    assert!(seen.iter().any(|event| matches!(event, AgentEvent::PermissionAutoDenied { .. })));
    assert!(!seen.iter().any(|event| matches!(event, AgentEvent::PermissionRequested { .. })));
    assert_eq!(text(&seen), "answer:reject_once");
}

#[test]
fn with_the_switch_on_the_user_decides() {
    let (agent, events) = start(true);
    agent.prompt("write").unwrap();
    until(&events, |event| matches!(event, AgentEvent::PermissionRequested { .. }));
    assert!(agent.prompt("again").is_err(), "one turn at a time");
    assert!(agent.answer_permission("unknown", "allow_once").is_err());
    agent.answer_permission("r1", "allow_once").unwrap();
    assert_eq!(text(&until(&events, ended)), "answer:allow_once");
}

#[test]
fn cancel_and_shutdown() {
    let (agent, events) = start(true);
    agent.prompt("wait").unwrap();
    until(&events, |event| matches!(event, AgentEvent::TurnStarted));
    agent.cancel().unwrap();
    let seen = until(&events, ended);
    assert!(matches!(seen.last(), Some(AgentEvent::TurnEnded { end }) if end.status == TurnStatus::Cancelled));
    assert!(agent.authenticate("x").is_err());
    agent.shutdown();
    until(&events, |event| matches!(event, AgentEvent::Exited { .. }));
}
