#![allow(dead_code)]
pub mod fake_server;

use fake_server::{FakeServer, Reply};
use folio_agent_openrouter::{OpenRouterAgent, OpenRouterConfig};
use folio_agent_protocol::{AccessMode, AgentEvent, McpServer, SharedAccess};
use std::path::PathBuf;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, mpsc};
use std::time::Duration;

pub const TEST_KEY: &str = "sk-or-v1-test-key-not-real-0000";
static NEXT_DIR: AtomicUsize = AtomicUsize::new(0);

pub struct Harness {
    pub agent: OpenRouterAgent,
    pub events: mpsc::Receiver<AgentEvent>,
    pub server: FakeServer,
    pub work_dir: PathBuf,
}

pub fn work_dir() -> PathBuf {
    let dir = std::env::temp_dir().join(format!("folio-or-test-{}-{}", std::process::id(), NEXT_DIR.fetch_add(1, Ordering::SeqCst)));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    dir
}

pub fn config(server: &FakeServer, work_dir: &PathBuf, mode: AccessMode) -> OpenRouterConfig {
    let log = work_dir.join("mcp-calls.log").to_string_lossy().into_owned();
    OpenRouterConfig {
        api_base: server.base.clone(),
        api_key: TEST_KEY.into(),
        model: String::new(),
        system_prompt: "You help with notes".into(),
        work_dir: work_dir.clone(),
        mcp_server: McpServer { name: "folio".into(), command: env!("CARGO_BIN_EXE_folio-fake-mcp").into(), args: vec!["--log".into(), log] },
        resume: None,
        rewind_at: None,
        access: SharedAccess::new(mode),
    }
}

pub fn start(mode: AccessMode, replies: Vec<Reply>) -> Harness {
    let server = FakeServer::start(replies);
    let work_dir = work_dir();
    let (sender, events) = mpsc::channel();
    let agent = OpenRouterAgent::start(config(&server, &work_dir, mode), Arc::new(move |event| drop(sender.send(event)))).unwrap();
    Harness { agent, events, server, work_dir }
}

impl Harness {
    pub fn until(&self, done: impl Fn(&AgentEvent) -> bool) -> Vec<AgentEvent> {
        let mut seen = Vec::new();
        loop {
            let event = self.events.recv_timeout(Duration::from_secs(15)).unwrap_or_else(|_| panic!("no event in time after {seen:?}"));
            let stop = done(&event);
            seen.push(event);
            if stop {
                return seen;
            }
        }
    }

    pub fn until_turn_ends(&self) -> Vec<AgentEvent> {
        self.until(|event| matches!(event, AgentEvent::TurnEnded { .. }))
    }

    pub fn mcp_calls(&self) -> Vec<String> {
        std::fs::read_to_string(self.work_dir.join("mcp-calls.log")).unwrap_or_default().lines().map(str::to_string).collect()
    }
}

pub fn turn_end(events: &[AgentEvent]) -> folio_agent_protocol::TurnEnd {
    events.iter().find_map(|event| match event {
        AgentEvent::TurnEnded { end } => Some(end.clone()),
        _ => None,
    }).expect("turn ended")
}
