mod common;

use common::fake_server::{FakeServer, text_reply, tool_reply};
use common::{config, turn_end, work_dir};
use folio_agent_openrouter::{History, OpenRouterAgent, tool_message, tool_message_with_pictures, user_message};
use folio_agent_protocol::{AccessMode, Agent, AgentEvent, TurnStatus};
use serde_json::{Value, json};
use std::sync::{Arc, mpsc};
use std::time::Duration;

fn picture(size: usize) -> String {
    format!("data:image/png;base64,{}", "A".repeat(size))
}

#[test]
fn openrouter_gets_the_same_text_as_before() {
    let server = FakeServer::start(vec![tool_reply("c1", "read_attachment", r#"{"bytes":4000}"#), text_reply("ok")]);
    let dir = work_dir();
    let mut settings = config(&server, &dir, AccessMode::Manual);
    settings.mcp_server.args.push("--pictures".into());
    let (sender, events) = mpsc::channel();
    let agent = OpenRouterAgent::start(settings, Arc::new(move |event| drop(sender.send(event)))).unwrap();
    agent.prompt("look").unwrap();
    let mut seen = Vec::new();
    while !matches!(seen.last(), Some(AgentEvent::TurnEnded { .. })) {
        seen.push(events.recv_timeout(Duration::from_secs(15)).unwrap());
    }
    assert_eq!(turn_end(&seen).status, TurnStatus::Completed);
    let body: Value = serde_json::from_str(&server.chat_requests()[1].body).unwrap();
    let answer = body["messages"].as_array().unwrap().iter().find(|message| message["role"] == "tool").unwrap().clone();
    assert_eq!(answer["content"], "# cat.png\n[image content left out]");
}

#[test]
fn a_picture_is_never_written_to_the_history_file() {
    let dir = work_dir();
    let mut history = History::load_or_new(&dir, None);
    history.messages = vec![user_message("look", &[]), tool_message_with_pictures("c1", "# cat.png", &[picture(5000)])];
    history.save(&dir).unwrap();
    let text = std::fs::read_to_string(dir.join("openrouter-history.json")).unwrap();
    assert!(!text.contains("AAAA") && text.contains("cat.png") && text.contains("no longer available"), "{text}");
    assert_eq!(tool_message_with_pictures("c1", "plain", &[]), tool_message("c1", "plain"));
}

#[test]
fn a_picture_does_not_push_the_conversation_out() {
    let mut history = History::default();
    history.messages = vec![user_message("first", &[]), tool_message_with_pictures("c1", "a", &[picture(3_000_000)]), user_message("second", &[])];
    assert_eq!(history.request_messages(400_000).len(), 3);
    for number in 0..100 {
        history.messages.push(user_message("more", &[]));
        history.messages.push(tool_message_with_pictures(&format!("d{number}"), "a", &[picture(10)]));
    }
    assert!(history.request_messages(400_000).len() < history.messages.len(), "pictures still count for something");
}

#[test]
fn only_the_newest_pictures_are_kept_when_they_are_too_many() {
    let mut history = History::default();
    for number in 0..5 {
        history.messages.push(tool_message_with_pictures(&format!("c{number}"), "a", &[picture(1000)]));
    }
    history.drop_old_tool_pictures(2500);
    let kept: Vec<bool> = history.messages.iter().map(|message| message["content"].to_string().contains("AAAA")).collect();
    assert_eq!(kept, [false, false, false, true, true]);
    assert_eq!(history.messages[0]["content"][1], json!({ "type": "text", "text": "[The image is no longer available]" }));
}
