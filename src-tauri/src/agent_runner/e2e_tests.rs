use super::cli_args::{AgentKind, RunRequest};
use super::detect::{current_search_dirs, find_in};
use super::events::AgentEvent;
use super::prepare::{RunPaths, prepare};
use super::run::{RunMap, start};
use std::sync::mpsc;
use std::time::Duration;

fn run_for_real(agent: AgentKind, model: &str, allow_writes: bool) -> (Vec<AgentEvent>, bool) {
    let root = std::env::temp_dir().join(format!("cairn-e2e-{}-{}-{}", agent.command(), allow_writes, std::process::id()));
    let data_dir = root.join("data");
    std::fs::create_dir_all(data_dir.join("files")).unwrap();
    cairn_store::Store::open(&data_dir.join("cairn.db")).unwrap();
    let cli = find_in(&current_search_dirs(), agent.command()).expect("agent CLI not installed");
    let mcp = super::mcp_path::resolve().unwrap();
    let request = RunRequest {
        thread_id: "e2e".into(),
        agent,
        prompt: "Create a page titled 'Agent panel test' in the Home space with a 2-item task list. Answer in one sentence.".into(),
        model: model.into(),
        effort: "low".into(),
        allow_writes,
        session_id: String::new(),
    };
    let paths = RunPaths { threads_dir: &root.join("threads"), data_dir: &data_dir, mcp_path: &mcp, cli_path: &cli };
    let run = prepare(&request, &paths).unwrap();
    let (sender, receiver) = mpsc::channel();
    start(&RunMap::default(), "e2e", run, move |event| {
        let _ = sender.send(event);
    })
    .unwrap();
    let mut events = Vec::new();
    while let Ok(event) = receiver.recv_timeout(Duration::from_secs(300)) {
        let done = matches!(event, AgentEvent::Done { .. });
        events.push(event);
        if done {
            break;
        }
    }
    let store = cairn_store::Store::open(&data_dir.join("cairn.db")).unwrap();
    let space = store.list_spaces().unwrap()[0].id;
    let made = store.list_nodes(space).unwrap().into_iter().any(|node| node.title == "Agent panel test");
    std::fs::remove_dir_all(&root).unwrap();
    (events, made)
}

#[test]
#[ignore = "runs the real Claude Code CLI; CAIRN_AGENT_E2E=1 cargo test -p cairn e2e -- --ignored"]
fn claude_creates_a_page_through_cairn_mcp() {
    let (events, made) = run_for_real(AgentKind::Claude, "haiku", true);
    assert!(made, "the page was not created: {events:?}");
    assert!(events.iter().any(|event| matches!(event, AgentEvent::ToolUse { name, .. } if name == "create_page")));
    assert!(matches!(events.last(), Some(AgentEvent::Done { steps, .. }) if *steps >= 1));
}

#[test]
#[ignore = "runs the real Gemini CLI"]
fn gemini_creates_a_page_through_cairn_mcp() {
    let (events, made) = run_for_real(AgentKind::Gemini, "gemini-2.5-flash", true);
    assert!(made, "the page was not created: {events:?}");
}

#[test]
#[ignore = "runs the real Claude Code CLI"]
fn claude_read_only_cannot_create_a_page() {
    let (events, made) = run_for_real(AgentKind::Claude, "haiku", false);
    assert!(!made, "a read-only run wrote a page: {events:?}");
    assert!(matches!(events.last(), Some(AgentEvent::Done { .. })));
}
