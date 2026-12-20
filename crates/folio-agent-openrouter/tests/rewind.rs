mod common;

use common::fake_server::{FakeServer, text_reply};
use common::{Harness, config, work_dir};
use folio_agent_openrouter::{History, OpenRouterAgent};
use folio_agent_protocol::{AccessMode, Agent, AgentEvent};
use serde_json::{Value, json};
use std::sync::{Arc, mpsc};

fn start_at(server: FakeServer, dir: &std::path::PathBuf, resume: Option<String>, rewind_at: Option<String>) -> Result<Harness, String> {
    let (sender, events) = mpsc::channel();
    let mut settings = config(&server, dir, AccessMode::Manual);
    settings.resume = resume;
    settings.rewind_at = rewind_at;
    let agent = OpenRouterAgent::start(settings, Arc::new(move |event| drop(sender.send(event))))?;
    Ok(Harness { agent, events, server, work_dir: dir.clone() })
}

fn checkpoint_of(events: &[AgentEvent]) -> String {
    let at = events.iter().position(|event| matches!(event, AgentEvent::Checkpoint { .. })).expect("a checkpoint");
    assert!(matches!(events[at + 1], AgentEvent::TurnEnded { .. }), "checkpoint comes right before the end: {events:?}");
    let AgentEvent::Checkpoint { id } = &events[at] else { unreachable!() };
    id.clone()
}

fn two_turns(dir: &std::path::PathBuf) -> (String, String) {
    let harness = start_at(FakeServer::start(vec![text_reply("One"), text_reply("Two")]), dir, None, None).unwrap();
    harness.agent.prompt("first").unwrap();
    let first = checkpoint_of(&harness.until_turn_ends());
    harness.agent.prompt("second").unwrap();
    checkpoint_of(&harness.until_turn_ends());
    harness.agent.shutdown();
    (saved(dir)["session_id"].as_str().unwrap().to_string(), first)
}

fn saved(dir: &std::path::PathBuf) -> Value {
    serde_json::from_str(&std::fs::read_to_string(dir.join("openrouter-history.json")).unwrap()).unwrap()
}

#[test]
fn every_turn_ends_with_its_own_checkpoint() {
    let dir = work_dir();
    let (_, first) = two_turns(&dir);
    assert!(!first.is_empty());
    let history = saved(&dir);
    let users: Vec<&Value> = history["messages"].as_array().unwrap().iter().filter(|message| message["role"] == "user").collect();
    assert_eq!(users.len(), 2);
    assert_eq!(users[0]["folio_turn"], first);
}

#[test]
fn rewinding_keeps_only_the_turns_up_to_the_checkpoint_under_a_new_session() {
    let dir = work_dir();
    let (old_session, first) = two_turns(&dir);
    let harness = start_at(FakeServer::start(vec![text_reply("Again")]), &dir, Some(old_session.clone()), Some(first)).unwrap();
    let started = harness.until(|event| matches!(event, AgentEvent::SessionReady { .. }));
    let new_session = started.iter().find_map(|event| match event {
        AgentEvent::SessionStarted { session_id } => Some(session_id.clone()),
        _ => None,
    });
    assert!(new_session.as_deref().is_some_and(|id| id != old_session), "{started:?}");
    let messages = saved(&dir)["messages"].as_array().unwrap().clone();
    assert_eq!(messages.len(), 2);
    assert_eq!(messages[0]["content"], "first");
    assert_eq!(messages[1]["content"], "One");

    harness.agent.prompt("edited second").unwrap();
    harness.until_turn_ends();
    let body: Value = serde_json::from_str(&harness.server.chat_requests()[0].body).unwrap();
    let contents: Vec<Value> = body["messages"].as_array().unwrap().iter().map(|message| message["content"].clone()).collect();
    assert_eq!(contents[1..], [json!("first"), json!("One"), json!("edited second")]);
    assert!(!harness.server.chat_requests()[0].body.contains("folio_turn"));
}

#[test]
fn a_checkpoint_that_is_not_in_the_history_refuses_to_start() {
    let dir = work_dir();
    let (old_session, _) = two_turns(&dir);
    let error = start_at(FakeServer::start(vec![]), &dir, Some(old_session), Some("t-missing".into())).err().expect("refused");
    assert!(error.contains("rewind"), "{error}");
}

#[test]
fn a_rewind_into_another_session_refuses_to_start() {
    let dir = work_dir();
    let (_, first) = two_turns(&dir);
    let error = start_at(FakeServer::start(vec![]), &dir, Some("or-other".into()), Some(first)).err().expect("refused");
    assert!(error.contains("rewind"), "{error}");
}

#[test]
fn history_rewind_drops_everything_after_the_kept_turn() {
    let mut history = History {
        session_id: "s".into(),
        messages: vec![
            json!({ "role": "user", "content": "a", "folio_turn": "t1" }),
            json!({ "role": "assistant", "content": null, "tool_calls": [{ "id": "c1" }] }),
            json!({ "role": "tool", "tool_call_id": "c1", "content": "ok" }),
            json!({ "role": "assistant", "content": "A" }),
            json!({ "role": "user", "content": "b", "folio_turn": "t2" }),
            json!({ "role": "assistant", "content": "B" }),
        ],
    };
    assert!(history.rewind_to("t9").is_err());
    history.rewind_to("t2").unwrap();
    assert_eq!(history.messages.len(), 6);
    history.rewind_to("t1").unwrap();
    assert_eq!(history.messages.len(), 4);
    assert_eq!(history.messages[3]["content"], "A");
}
