use cairn_agent_acp::{AcpClient, AcpConfig, LaunchSpec};
use cairn_agent_protocol::{AccessMode, Agent, AgentEvent, SharedAccess};
use std::sync::{Arc, mpsc};
use std::time::Duration;

#[test]
#[ignore = "talks to a real ACP agent: CAIRN_ACP_COMMAND='opencode acp' cargo test -p cairn-agent-acp real -- --ignored --nocapture"]
fn real_agent_answers_a_prompt() {
    let command = std::env::var("CAIRN_ACP_COMMAND").expect("set CAIRN_ACP_COMMAND");
    let mut words = command.split_whitespace().map(String::from);
    let program = words.next().unwrap();
    let cwd = std::env::temp_dir().join(format!("cairn-acp-real-{}", std::process::id()));
    std::fs::create_dir_all(&cwd).unwrap();
    let path = std::env::var("PATH").unwrap_or_default();
    let config = AcpConfig {
        agent_id: "real".into(),
        name: program.clone(),
        launch: LaunchSpec { program: program.into(), args: words.collect(), cwd, env: vec![("PATH".into(), path)] },
        system_prompt: "Answer briefly.".into(),
        access: SharedAccess::new(AccessMode::Manual),
        ..AcpConfig::default()
    };
    let (sender, events) = mpsc::channel();
    let client = AcpClient::start(config, Arc::new(move |event| drop(sender.send(event)))).unwrap();
    let session = client.session();
    eprintln!("session: {:?} options: {:?}", session.session_id, session.options.iter().map(|o| (&o.id, &o.current, o.values.len())).collect::<Vec<_>>());
    if session.needs_sign_in {
        eprintln!("needs sign-in: {:?}", session.auth_methods);
        return;
    }
    client.prompt("Reply with the single word: pong").unwrap();
    let mut text = String::new();
    while let Ok(event) = events.recv_timeout(Duration::from_secs(180)) {
        match event {
            AgentEvent::MessageDelta { text: piece, .. } => text.push_str(&piece),
            AgentEvent::TurnEnded { end } => {
                eprintln!("ended {:?}: {text}", end.status);
                break;
            }
            _ => {}
        }
    }
    assert!(text.to_lowercase().contains("pong"), "{text}");
}
