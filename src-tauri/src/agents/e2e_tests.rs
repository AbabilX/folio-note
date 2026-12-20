use folio_agent::{SessionRequest, start_session};
use folio_agent_protocol::{AccessMode, Agent, AgentEvent, SharedAccess};
use std::path::PathBuf;
use std::sync::{Arc, mpsc};
use std::time::Duration;

const PROMPT: &str = "Create a page titled 'Agent panel test' in the Home space with a 2-item task list. Answer in one sentence.";

struct Run {
    root: PathBuf,
    data_dir: PathBuf,
    agent: Box<dyn Agent>,
    events: mpsc::Receiver<AgentEvent>,
}

fn start(agent_id: &str, mode: AccessMode) -> Result<Run, String> {
    let root = std::env::temp_dir().join(format!("folio-e2e-{agent_id}-{mode:?}-{}", std::process::id()));
    let data_dir = root.join("data");
    std::fs::create_dir_all(data_dir.join("files")).unwrap();
    folio_store::Store::open(&data_dir.join("folio.db")).unwrap();
    let request = SessionRequest {
        agent_id: agent_id.into(),
        data_dir: data_dir.clone(),
        work_dir: folio_agent::private_dir(&root.join("work")).unwrap(),
        mcp_path: super::mcp_path::resolve()?,
        secrets_dir: root.join("secrets"),
        resume: None,
        rewind_at: None,
        access: SharedAccess::new(mode),
    };
    let (sender, events) = mpsc::channel();
    let agent = start_session(&request, Arc::new(move |event| drop(sender.send(event))))?;
    Ok(Run { root, data_dir, agent, events })
}

impl Run {
    fn answer_all_and_finish(&self) -> Vec<AgentEvent> {
        let mut seen = Vec::new();
        while let Ok(event) = self.events.recv_timeout(Duration::from_secs(300)) {
            if let AgentEvent::PermissionRequested { request } = &event {
                let allow = request.options.iter().find(|option| !option.kind.rejects()).unwrap();
                self.agent.answer_permission(&request.request_id, &allow.id).unwrap();
            }
            let done = matches!(event, AgentEvent::TurnEnded { .. } | AgentEvent::Exited { .. });
            seen.push(event);
            if done {
                break;
            }
        }
        seen
    }

    fn page_made(&self) -> bool {
        let store = folio_store::Store::open(&self.data_dir.join("folio.db")).unwrap();
        let space = store.list_spaces().unwrap()[0].id;
        store.list_nodes(space).unwrap().into_iter().any(|node| node.title == "Agent panel test")
    }
}

impl Drop for Run {
    fn drop(&mut self) {
        self.agent.shutdown();
        let _ = std::fs::remove_dir_all(&self.root);
    }
}

#[test]
#[ignore = "runs the real Claude Code through the helper; cargo test -p folio-note e2e -- --ignored"]
fn claude_creates_a_page_through_folio_mcp() {
    let run = start("claude", AccessMode::AcceptEdits).unwrap();
    let haiku = run.agent.session().option("model").and_then(|option| option.values.iter().find(|value| value.id.contains("haiku")).cloned());
    if let Some(haiku) = haiku {
        run.agent.set_option("model", &haiku.id).unwrap();
    }
    run.agent.prompt(PROMPT).unwrap();
    let events = run.answer_all_and_finish();
    assert!(run.page_made(), "the page was not created: {events:?}");
    assert!(events.iter().any(|event| matches!(event, AgentEvent::SessionStarted { .. })));
}

#[test]
#[ignore = "runs the real Claude Code through the helper"]
fn claude_plan_mode_cannot_create_a_page() {
    let run = start("claude", AccessMode::Plan).unwrap();
    run.agent.prompt(PROMPT).unwrap();
    let events = run.answer_all_and_finish();
    assert!(!run.page_made(), "a read-only run wrote a page: {events:?}");
    assert!(events.iter().any(|event| matches!(event, AgentEvent::PermissionAutoDenied { .. })), "{events:?}");
}

#[test]
#[ignore = "runs the real Gemini CLI over ACP"]
fn gemini_starts_over_acp_and_reports_setup() {
    let run = match start("gemini", AccessMode::AcceptEdits) {
        Ok(run) => run,
        Err(error) => panic!("gemini did not start: {error}"),
    };
    let session = run.agent.session();
    if session.needs_sign_in {
        eprintln!("gemini needs sign-in: {:?}", session.auth_methods);
        return;
    }
    run.agent.prompt(PROMPT).unwrap();
    let events = run.answer_all_and_finish();
    assert!(run.page_made(), "the page was not created: {events:?}");
}
