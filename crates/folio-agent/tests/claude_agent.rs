use folio_agent::{ClaudeAgent, SessionRequest};
use folio_agent_protocol::{ACCESS_MODES, AccessMode, Agent, AgentEvent, PLAN_REASON, SharedAccess, TurnStatus};
use std::sync::{Arc, mpsc};
use std::time::Duration;

fn start(mode: AccessMode) -> (ClaudeAgent, mpsc::Receiver<AgentEvent>) {
    start_from(mode, None)
}

fn start_from(mode: AccessMode, rewind_at: Option<String>) -> (ClaudeAgent, mpsc::Receiver<AgentEvent>) {
    let work_dir = std::env::temp_dir().join(format!("folio-claude-test-{}", std::process::id()));
    std::fs::create_dir_all(&work_dir).unwrap();
    let request = SessionRequest {
        agent_id: "claude".into(),
        data_dir: "/data".into(),
        work_dir,
        mcp_path: "/bin/folio-mcp".into(),
        secrets_dir: "/nowhere".into(),
        resume: Some("old-session".into()),
        rewind_at,
        access: SharedAccess::new(mode),
    };
    let (sender, events) = mpsc::channel();
    let program = env!("CARGO_BIN_EXE_folio-fake-claude-helper").into();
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
fn start_hands_over_folio_mcp_resume_and_options() {
    let (agent, _events) = start(AccessMode::Manual);
    let session = agent.session();
    assert_eq!(session.session_id.as_deref(), Some("old-session"));
    assert_eq!(session.commands[0].name, "folio");
    assert_eq!(session.commands[0].description, "--data-dir /data");
    assert_eq!(agent.set_option("model", "haiku").unwrap().option("model").unwrap().current, "haiku");
    assert!(agent.set_option("model", "gpt").is_err());
    assert_eq!(session.access_modes, ACCESS_MODES);
    assert_eq!(session.access_mode, AccessMode::Manual);
}

#[test]
fn a_turn_streams_and_records_the_new_session_id() {
    let (agent, events) = start(AccessMode::Manual);
    agent.prompt("hi").unwrap();
    let seen = until(&events, ended);
    assert_eq!(text(&seen), "hello mode=manual");
    assert_eq!(agent.session().session_id.as_deref(), Some("claude-session-1"));
    assert_eq!(agent.set_access_mode(AccessMode::AcceptEdits).unwrap().access_mode, AccessMode::AcceptEdits);
    agent.prompt("hi").unwrap();
    assert_eq!(text(&until(&events, ended)), "hello mode=accept_edits");
    assert!(agent.reset_always_allowed().unwrap().always_allowed.is_empty());
}

#[test]
fn plan_mode_denies_folio_writes_even_if_the_helper_asks() {
    let (agent, events) = start(AccessMode::Plan);
    agent.prompt("write").unwrap();
    let seen = until(&events, ended);
    assert!(seen.iter().any(|event| matches!(event, AgentEvent::PermissionAutoDenied { reason, .. } if reason == PLAN_REASON)));
    assert!(!seen.iter().any(|event| matches!(event, AgentEvent::PermissionRequested { .. })));
    assert_eq!(text(&seen), "answer:reject_once");
}

#[test]
fn the_helper_leaving_plan_mode_moves_folio_to_manual() {
    let (agent, events) = start(AccessMode::Plan);
    agent.prompt("leave_plan").unwrap();
    until(&events, ended);
    assert_eq!(agent.session().access_mode, AccessMode::Manual);
    agent.prompt("write").unwrap();
    until(&events, |event| matches!(event, AgentEvent::PermissionRequested { .. }));
}

#[test]
fn manual_mode_lets_the_user_decide() {
    let (agent, events) = start(AccessMode::Manual);
    agent.prompt("write").unwrap();
    until(&events, |event| matches!(event, AgentEvent::PermissionRequested { .. }));
    assert!(agent.prompt("again").is_err(), "one turn at a time");
    assert!(agent.answer_permission("unknown", "allow_once").is_err());
    agent.answer_permission("r1", "allow_once").unwrap();
    assert_eq!(text(&until(&events, ended)), "answer:allow_once");
}

#[test]
fn cancel_and_shutdown() {
    let (agent, events) = start(AccessMode::Manual);
    agent.prompt("wait").unwrap();
    until(&events, |event| matches!(event, AgentEvent::TurnStarted));
    agent.cancel().unwrap();
    let seen = until(&events, ended);
    assert!(matches!(seen.last(), Some(AgentEvent::TurnEnded { end }) if end.status == TurnStatus::Cancelled));
    assert!(agent.authenticate("x").is_err());
    agent.shutdown();
    until(&events, |event| matches!(event, AgentEvent::Exited { .. }));
}

#[test]
fn attachments_reach_the_helper_and_bad_ones_stop_here() {
    use folio_agent_protocol::{Attachment, AttachmentKind};
    let (agent, events) = start(AccessMode::Manual);
    assert!(agent.session().prompt_support.images && agent.session().prompt_support.pdfs);
    let png = Attachment { kind: AttachmentKind::Image, name: "a.png".into(), media_type: "image/png".into(), data: "iVBORw0KGgoAAAAN".into() };
    let fake = Attachment { data: "JVBERi0xLjQK".into(), ..png.clone() };
    assert!(agent.prompt_with("hi", &[fake]).is_err(), "a PDF dressed as a PNG never leaves Folio Note");
    agent.prompt_with("hi", &[png]).unwrap();
    assert!(text(&until(&events, ended)).contains("attachments=image"));
}

#[test]
fn a_rewind_asks_the_helper_to_fork_at_the_checkpoint() {
    let (agent, _events) = start_from(AccessMode::Manual, Some("uuid-7".into()));
    assert_eq!(agent.session().session_id.as_deref(), Some("old-session@uuid-7"));
}
