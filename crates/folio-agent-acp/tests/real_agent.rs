use folio_agent_acp::{AcpClient, AcpConfig, LaunchSpec};
use folio_agent_protocol::{AccessMode, Agent, AgentEvent, SharedAccess};
use std::sync::{Arc, mpsc};
use std::time::Duration;

#[test]
#[ignore = "talks to a real ACP agent: FOLIO_ACP_COMMAND='opencode acp' cargo test -p folio-agent-acp real -- --ignored --nocapture"]
fn real_agent_answers_a_prompt() {
    let command = std::env::var("FOLIO_ACP_COMMAND").expect("set FOLIO_ACP_COMMAND");
    let mut words = command.split_whitespace().map(String::from);
    let program = words.next().unwrap();
    let cwd = std::env::temp_dir().join(format!("folio-acp-real-{}", std::process::id()));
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

#[test]
#[ignore = "talks to a real agy acp agent: FOLIO_ACP_COMMAND='agy acp' cargo test -p folio-agent-acp real_agent_elicitation -- --ignored --nocapture"]
fn real_agent_elicitation_roundtrip() {
    let command = std::env::var("FOLIO_ACP_COMMAND").unwrap_or_else(|_| "agy acp".into());
    let mut words = command.split_whitespace().map(String::from);
    let program = words.next().unwrap();
    let cwd = std::env::temp_dir().join(format!("folio-acp-elicit-{}", std::process::id()));
    std::fs::create_dir_all(&cwd).unwrap();
    let path = std::env::var("PATH").unwrap_or_default();
    let config = AcpConfig {
        agent_id: "gemini".into(),
        name: "Antigravity".into(),
        launch: LaunchSpec { program: program.into(), args: words.collect(), cwd, env: vec![("PATH".into(), path)] },
        system_prompt: "Answer briefly.".into(),
        access: SharedAccess::new(AccessMode::Auto),
        ..AcpConfig::default()
    };
    let (sender, events) = mpsc::channel();
    let client = AcpClient::start(config, Arc::new(move |event| drop(sender.send(event)))).unwrap();
    client.prompt("Call your ask_question tool right now with one single-select question offering options Alpha and Beta.").unwrap();
    let mut saw_question = false;
    let mut text = String::new();
    while let Ok(event) = events.recv_timeout(Duration::from_secs(60)) {
        match event {
            AgentEvent::PermissionRequested { request } => {
                eprintln!("GOT QUESTION: {} input={:?}", request.tool.title, request.tool.input);
                saw_question = request.tool.title == "AskUserQuestion";
                let q = request.tool.input.as_ref().and_then(|v| v["questions"][0]["question"].as_str()).unwrap_or("").to_string();
                let ans = serde_json::json!({
                    "answers": { q.clone(): "Beta" },
                    "selections": { q: { "labels": ["Beta"] } }
                })
                .to_string();
                client.answer_permission(&request.request_id, &ans).unwrap();
            }
            AgentEvent::MessageDelta { text: piece, .. } => text.push_str(&piece),
            AgentEvent::TurnEnded { end } => {
                eprintln!("ENDED {:?}: {text}", end.status);
                break;
            }
            _ => {}
        }
    }
    assert!(saw_question, "expected PermissionRequested for AskUserQuestion");
}
