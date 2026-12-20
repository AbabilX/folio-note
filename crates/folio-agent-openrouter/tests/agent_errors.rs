mod common;

use common::fake_server::{FakeServer, Reply, data, text_reply};
use common::{TEST_KEY, config, start, turn_end, work_dir};
use folio_agent_openrouter::{Api, ApiError, OpenRouterAgent};
use folio_agent_protocol::{AccessMode, Agent, AgentEvent, SetupKind, TurnStatus};
use std::sync::Arc;
use std::time::{Duration, Instant};

fn failed_message(replies: Vec<Reply>) -> (String, Vec<AgentEvent>) {
    let harness = start(AccessMode::Manual, replies);
    harness.agent.prompt("hi").unwrap();
    let events = harness.until_turn_ends();
    let end = turn_end(&events);
    assert_eq!(end.status, TurnStatus::Failed);
    (end.message.unwrap_or_default(), events)
}

#[test]
fn a_rejected_key_fails_the_turn_and_asks_for_setup() {
    let (message, events) = failed_message(vec![Reply::Status(401, r#"{"error":{"message":"User not found."}}"#.into())]);
    assert!(message.contains("did not accept your API key"), "{message}");
    assert!(events.iter().any(|event| matches!(event, AgentEvent::SetupNeeded { issue } if issue.kind == SetupKind::SignIn)));
}

#[test]
fn no_credits_is_explained() {
    let (message, _) = failed_message(vec![Reply::Status(402, r#"{"error":{"message":"Insufficient credits"}}"#.into())]);
    assert!(message.contains("out of credits"), "{message}");
}

#[test]
fn a_model_without_tools_is_explained() {
    let (message, _) = failed_message(vec![Reply::Status(404, r#"{"error":{"message":"No endpoints found that support tool use"}}"#.into())]);
    assert!(message.contains("cannot use tools"), "{message}");
}

#[test]
fn a_rate_limit_is_retried_then_answered() {
    let harness = start(AccessMode::Manual, vec![Reply::Status(429, "{}".into()), text_reply("Later")]);
    harness.agent.prompt("hi").unwrap();
    let events = harness.until_turn_ends();
    assert_eq!(turn_end(&events).status, TurnStatus::Completed);
    assert_eq!(harness.server.chat_requests().len(), 2);
}

#[test]
fn a_rate_limit_that_lasts_gives_up_after_three_tries() {
    let busy = || Reply::Status(429, "{}".into());
    let (message, _) = failed_message(vec![busy(), busy(), busy()]);
    assert!(message.contains("Too many requests"), "{message}");
}

#[test]
fn stop_ends_the_turn_at_once_and_nothing_follows() {
    let hang = Reply::Hang(vec![data(r#"{"choices":[{"delta":{"content":"Thinking"}}]}"#)]);
    let harness = start(AccessMode::Manual, vec![hang, text_reply("next")]);
    harness.agent.prompt("long job").unwrap();
    harness.until(|event| matches!(event, AgentEvent::MessageDelta { .. }));
    let asked = Instant::now();
    harness.agent.cancel().unwrap();
    let events = harness.until_turn_ends();
    assert_eq!(turn_end(&events).status, TurnStatus::Cancelled);
    assert!(asked.elapsed() < Duration::from_secs(1));
    assert!(harness.events.recv_timeout(Duration::from_millis(300)).is_err());
    harness.agent.prompt("again").unwrap();
    let events = harness.until_turn_ends();
    assert_eq!(turn_end(&events).status, TurnStatus::Completed);
}

#[test]
fn starting_without_a_key_is_refused() {
    let server = FakeServer::start(vec![]);
    let dir = work_dir();
    let mut settings = config(&server, &dir, AccessMode::Manual);
    settings.api_key = String::new();
    let error = OpenRouterAgent::start(settings, Arc::new(|_| {})).err().unwrap();
    assert!(error.contains("API key"));
}

#[test]
fn the_history_is_resumed_by_session_id() {
    let server = FakeServer::start(vec![text_reply("one"), text_reply("two")]);
    let dir = work_dir();
    let (sender, events) = std::sync::mpsc::channel();
    let agent = OpenRouterAgent::start(config(&server, &dir, AccessMode::Manual), Arc::new(move |event| drop(sender.send(event)))).unwrap();
    let session_id = agent.session().session_id.unwrap();
    agent.prompt("first").unwrap();
    while !matches!(events.recv_timeout(Duration::from_secs(10)).unwrap(), AgentEvent::TurnEnded { .. }) {}
    agent.shutdown();
    let mut again = config(&server, &dir, AccessMode::Manual);
    again.resume = Some(session_id.clone());
    let (sender, events) = std::sync::mpsc::channel();
    let agent = OpenRouterAgent::start(again, Arc::new(move |event| drop(sender.send(event)))).unwrap();
    assert_eq!(agent.session().session_id.as_deref(), Some(session_id.as_str()));
    agent.prompt("second").unwrap();
    while !matches!(events.recv_timeout(Duration::from_secs(10)).unwrap(), AgentEvent::TurnEnded { .. }) {}
    let body = &server.chat_requests()[1].body;
    assert!(body.contains("first") && body.contains("one") && body.contains("second"), "{body}");
}

#[test]
fn checking_a_key_and_listing_models_use_the_api() {
    let server = FakeServer::start(vec![Reply::Status(200, r#"{"data":{"label":"sk-or-v1-abc...xyz","limit_remaining":4.5,"usage":0.5}}"#.into())]);
    let api = Api::new(&server.base, TEST_KEY, Duration::from_secs(5));
    let check = api.check_key().unwrap();
    assert_eq!(check.limit_remaining, Some(4.5));
    assert!(!serde_json::to_string(&check).unwrap().contains("sk-or"));
    assert_eq!(api.models().unwrap().len(), 2);
    let bad = FakeServer::start(vec![Reply::Status(401, "{}".into())]);
    let error = Api::new(&bad.base, "nope-nope-nope", Duration::from_secs(5)).check_key().unwrap_err();
    assert!(error.friendly().contains("API key"));
}

#[test]
fn no_connection_is_reported_as_offline() {
    let closed = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
    let base = format!("http://{}/api/v1", closed.local_addr().unwrap());
    drop(closed);
    let error = Api::new(&base, TEST_KEY, Duration::from_secs(5)).check_key().unwrap_err();
    assert_eq!(error, ApiError::Offline);
}
