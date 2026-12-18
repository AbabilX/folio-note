#![allow(dead_code)]
use cairn_agent_acp::{AcpClient, AcpConfig, LaunchSpec};
use cairn_agent_protocol::{AgentEvent, McpServer, NotesAccess};
use std::sync::{Arc, mpsc};
use std::time::Duration;

pub struct Harness {
    pub client: AcpClient,
    pub events: mpsc::Receiver<AgentEvent>,
    pub access: NotesAccess,
}

pub fn start(allow_writes: bool, env: Vec<(String, String)>) -> Harness {
    start_with_auth(allow_writes, env, None)
}

pub fn start_with_auth(allow_writes: bool, env: Vec<(String, String)>, auth_method: Option<String>) -> Harness {
    let cwd = std::env::temp_dir().join(format!("cairn-acp-test-{}", std::process::id()));
    std::fs::create_dir_all(&cwd).unwrap();
    let access = NotesAccess::new(allow_writes);
    let config = AcpConfig {
        agent_id: "fake".into(),
        name: "Fake agent".into(),
        launch: LaunchSpec { program: env!("CARGO_BIN_EXE_cairn-fake-acp-agent").into(), args: vec![], cwd, env },
        auth_method,
        mcp_servers: vec![McpServer { name: "cairn".into(), command: "/bin/cairn-mcp".into(), args: vec![] }],
        system_prompt: "Use cairn tools".into(),
        notes_access: access.clone(),
        ..AcpConfig::default()
    };
    let (sender, events) = mpsc::channel();
    let client = AcpClient::start(config, Arc::new(move |event| drop(sender.send(event)))).unwrap();
    Harness { client, events, access }
}

impl Harness {
    pub fn until(&self, done: impl Fn(&AgentEvent) -> bool) -> Vec<AgentEvent> {
        let mut seen = Vec::new();
        loop {
            let event = self.events.recv_timeout(Duration::from_secs(10)).unwrap_or_else(|_| panic!("no event in time after {seen:?}"));
            let finished = done(&event);
            seen.push(event);
            if finished {
                return seen;
            }
        }
    }

    pub fn turn(&self) -> Vec<AgentEvent> {
        self.until(|event| matches!(event, AgentEvent::TurnEnded { .. }))
    }
}

pub fn text_of(events: &[AgentEvent]) -> String {
    events
        .iter()
        .filter_map(|event| match event {
            AgentEvent::MessageDelta { text, .. } => Some(text.as_str()),
            _ => None,
        })
        .collect()
}
