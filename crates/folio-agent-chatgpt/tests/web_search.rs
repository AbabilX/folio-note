mod support;

use folio_agent_chatgpt::{ChatGptConfig, start_chatgpt};
use folio_agent_openrouter::ToolAgent;
use folio_agent_protocol::*;
use serde_json::{Value, json};
use std::sync::{Arc, mpsc};
use std::time::Duration;
use support::replies::*;
use support::server::{FakeOpenAi, Reply};
use support::*;

struct Chat {
    agent: ToolAgent,
    events: mpsc::Receiver<AgentEvent>,
    server: FakeOpenAi,
    access: SharedAccess,
}

impl Chat {
    fn start(mode: AccessMode, replies: Vec<Reply>) -> Self {
        let (server, dir) = (FakeOpenAi::start(), data_dir());
        sign_in(&chatgpt(&server, &dir), &server).unwrap();
        server.change(|script| script.replies = replies.into());
        let access = SharedAccess::new(mode);
        let config = ChatGptConfig {
            addresses: addresses(&server),
            data_dir: dir.clone(),
            system_prompt: "You help with notes".into(),
            work_dir: dir.clone(),
            mcp_server: McpServer { name: "folio".into(), command: env!("CARGO_BIN_EXE_folio-fake-mcp-for-chatgpt").into(), args: vec!["--log".into(), dir.join("calls.log").to_string_lossy().into_owned()] },
            resume: None,
            rewind_at: None,
            access: access.clone(),
        };
        let (sender, events) = mpsc::channel();
        let agent = start_chatgpt(config, Arc::new(move |event| drop(sender.send(event)))).unwrap();
        Self { agent, events, server, access }
    }

    fn turn(&self, text: &str) -> (TurnEnd, Vec<AgentEvent>) {
        self.agent.prompt(text).unwrap();
        let mut seen = Vec::new();
        loop {
            let event = self.events.recv_timeout(Duration::from_secs(15)).unwrap();
            seen.push(event.clone());
            if let AgentEvent::TurnEnded { end } = event {
                return (end, seen);
            }
        }
    }

    fn bodies(&self) -> Vec<Value> {
        self.server.seen("/v1/responses").iter().map(|seen| serde_json::from_str(&seen.body).unwrap()).collect()
    }

    /// The web search entry of each request.
    fn searches_offered(&self) -> Vec<Option<Value>> {
        self.bodies().iter().map(|body| body["tools"].as_array().unwrap().iter().find(|tool| tool["type"] == "web_search").cloned()).collect()
    }
}

fn refused(param: &str) -> Reply {
    Reply::Status(400, format!(r#"{{"error":{{"code":"invalid_value","param":"{param}"}}}}"#))
}

#[test]
fn only_bypass_mode_lets_the_search_open_live_pages() {
    for mode in ACCESS_MODES {
        let chat = Chat::start(mode, vec![text_reply("ok")]);
        chat.turn("news?");
        let live = mode == AccessMode::Bypass;
        assert_eq!(chat.searches_offered(), [Some(json!({ "type": "web_search", "external_web_access": live }))], "{mode:?}");
        assert_eq!(chat.bodies()[0]["tools"][0]["name"], "folio");
    }
}

#[test]
fn leaving_bypass_mode_ends_live_pages_in_the_same_conversation() {
    let chat = Chat::start(AccessMode::Bypass, vec![text_reply("ok"), text_reply("ok")]);
    chat.turn("one");
    chat.access.set_mode(AccessMode::Auto);
    chat.turn("two");
    let live: Vec<Value> = chat.searches_offered().into_iter().map(|tool| tool.unwrap()["external_web_access"].clone()).collect();
    assert_eq!(live, [true, false]);
}

#[test]
fn a_search_is_a_step_and_goes_back_in_the_next_request() {
    let found = search_item(json!({ "type": "search", "queries": ["dhaka weather"] }));
    let begun = json!({ "type": "response.output_item.added", "item": { "type": "web_search_call", "id": "ws_1", "status": "in_progress" } });
    let mut events = vec![begun, done(found.clone())];
    events.extend(text_events("Sunny"));
    let chat = Chat::start(AccessMode::Auto, vec![Reply::Stream(events), text_reply("Yes")]);
    let (end, events) = chat.turn("weather?");
    assert_eq!((end.status, end.steps), (TurnStatus::Completed, 1));
    let cards: Vec<(String, ToolStatus, String)> = events.iter().filter_map(|event| if let AgentEvent::Tool { tool } = event { Some((tool.id.clone(), tool.status, tool.title.clone())) } else { None }).collect();
    assert_eq!(cards, [("ws_1".into(), ToolStatus::Running, "Searching the web".into()), ("ws_1".into(), ToolStatus::Completed, "Searched the web · dhaka weather".into())]);
    chat.turn("sure?");
    assert_eq!(chat.bodies()[1]["input"][1], found);
}

#[test]
fn a_model_without_web_search_still_answers_and_is_not_offered_it_again() {
    let chat = Chat::start(AccessMode::Auto, vec![refused("tools[1].type"), text_reply("Hi"), text_reply("Again")]);
    assert_eq!(chat.turn("hi").0.status, TurnStatus::Completed);
    chat.turn("more");
    let offered: Vec<bool> = chat.searches_offered().iter().map(Option::is_some).collect();
    assert_eq!(offered, [true, false, false]);
    assert_eq!(chat.bodies()[1]["tools"][0]["name"], "folio");
}

#[test]
fn refused_summaries_and_refused_search_are_both_left_out() {
    let chat = Chat::start(AccessMode::Auto, vec![refused("reasoning.summary"), refused("tools"), text_reply("Hi")]);
    assert_eq!(chat.turn("hi").0.status, TurnStatus::Completed);
    let last = chat.bodies()[2].clone();
    assert!(last.get("reasoning").is_none() && chat.searches_offered()[2].is_none());
}

#[test]
fn another_problem_with_the_tools_does_not_turn_the_search_off() {
    let chat = Chat::start(AccessMode::Auto, vec![refused("tools[0]"), refused("tools[0]"), text_reply("Hi")]);
    assert_eq!(chat.turn("hi").0.status, TurnStatus::Failed);
    chat.turn("again");
    assert!(chat.searches_offered()[2].is_some());
}
