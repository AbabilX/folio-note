mod common;

use common::fake_server::{FakeServer, text_reply, tool_reply};
use common::{config, work_dir};
use folio_agent_openrouter::{OpenRouterAgent, chat_body, tool_message, tool_message_with_pictures, user_message};
use folio_agent_protocol::{AccessMode, Agent, AgentEvent};
use serde_json::{Value, json};
use std::sync::{Arc, mpsc};
use std::time::Duration;

const PICTURE: &str = "data:image/png;base64,iVBORw0K";

fn roles(body: &Value) -> Vec<&str> {
    body["messages"].as_array().unwrap().iter().map(|message| message["role"].as_str().unwrap()).collect()
}

#[test]
fn pictures_of_tools_follow_the_last_tool_answer_as_a_user_message() {
    let asked = json!({ "role": "assistant", "content": null, "tool_calls": [{ "id": "a" }, { "id": "b" }] });
    let messages = [user_message("look", &[]), asked, tool_message_with_pictures("a", "# cat.png", &[PICTURE.to_string()]), tool_message("b", "text"), json!({ "role": "assistant", "content": "A cat" })];
    let body = chat_body("m", "sys", &messages, &[], true);
    assert_eq!(roles(&body), ["system", "user", "assistant", "tool", "tool", "user", "assistant"]);
    assert_eq!(body["messages"][3], json!({ "role": "tool", "tool_call_id": "a", "content": "# cat.png" }));
    assert_eq!(body["messages"][5]["content"][1]["image_url"]["url"], PICTURE);

    let blind = chat_body("m", "sys", &messages, &[], false);
    assert_eq!(roles(&blind), ["system", "user", "assistant", "tool", "tool", "assistant"]);
    assert!(!blind.to_string().contains("iVBOR") && blind["messages"][3]["content"].as_str().unwrap().contains("cannot see"));
}

#[test]
fn only_a_model_that_sees_pictures_gets_them() {
    for (model, sees) in [("openai/gpt-5", true), ("test/blind", false)] {
        let server = FakeServer::start(vec![tool_reply("c1", "read_attachment", r#"{"bytes":4000}"#), text_reply("A cat")]);
        let mut settings = config(&server, &work_dir(), AccessMode::Manual);
        settings.model = model.into();
        settings.mcp_server.args.push("--pictures".into());
        let (sender, events) = mpsc::channel();
        let agent = OpenRouterAgent::start(settings, Arc::new(move |event| drop(sender.send(event)))).unwrap();
        agent.prompt("what is on it?").unwrap();
        while !matches!(events.recv_timeout(Duration::from_secs(15)).unwrap(), AgentEvent::TurnEnded { .. }) {}
        assert_eq!(server.chat_requests()[1].body.contains("iVBOR"), sees, "{model}");
    }
}
