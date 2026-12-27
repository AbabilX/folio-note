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

const THINKING: &str = "thought_level";

struct Session {
    agent: ToolAgent,
    events: mpsc::Receiver<AgentEvent>,
    server: FakeOpenAi,
}

fn model(id: &str, levels: Value) -> Value {
    json!({ "slug": id, "display_name": id, "visibility": "list", "supported_reasoning_levels": levels })
}

fn levels(names: &[&str]) -> Value {
    names.iter().map(|name| json!({ "effort": name, "description": "" })).collect()
}

fn begin(models: Vec<Value>, replies: Vec<Reply>) -> Session {
    let (server, dir) = (FakeOpenAi::start(), data_dir());
    sign_in(&chatgpt(&server, &dir), &server).unwrap();
    server.change(|script| (script.models, script.replies) = ((200, json!({ "models": models }).to_string()), replies.into()));
    let config = ChatGptConfig {
        addresses: addresses(&server),
        data_dir: dir.clone(),
        system_prompt: "You help with notes".into(),
        work_dir: dir,
        mcp_server: McpServer { name: "folio".into(), command: env!("CARGO_BIN_EXE_folio-fake-mcp-for-chatgpt").into(), args: vec![] },
        resume: None,
        rewind_at: None,
        access: SharedAccess::new(AccessMode::Manual),
    };
    let (sender, events) = mpsc::channel();
    let agent = start_chatgpt(config, Arc::new(move |event| drop(sender.send(event)))).unwrap();
    Session { agent, events, server }
}

impl Session {
    fn turn(&self) -> TurnEnd {
        self.agent.prompt("hi").unwrap();
        loop {
            if let AgentEvent::TurnEnded { end } = self.events.recv_timeout(Duration::from_secs(15)).unwrap() {
                return end;
            }
        }
    }

    fn asked(&self) -> Vec<Value> {
        self.server.seen("/v1/responses").iter().map(|seen| serde_json::from_str::<Value>(&seen.body).unwrap()["reasoning"].clone()).collect()
    }
}

fn offered(session: &SessionInfo) -> Vec<(String, String)> {
    session.option(THINKING).map(|option| option.values.iter().map(|value| (value.id.clone(), value.name.clone())).collect()).unwrap_or_default()
}

fn ids(session: &SessionInfo) -> Vec<String> {
    offered(session).into_iter().map(|(id, _)| id).collect()
}

#[test]
fn the_levels_are_the_ones_of_the_chosen_model() {
    let session = begin(vec![model("sol", levels(&["low", "xhigh"])), model("astra", levels(&["low", "max"])), model("plain", json!([]))], vec![]);
    let first = session.agent.session();
    assert_eq!(first.option(THINKING).unwrap().category, OptionCategory::ThoughtLevel);
    assert_eq!(first.option(THINKING).unwrap().current, "default");
    assert_eq!(offered(&first)[2], ("xhigh".into(), "Extra high".into()));
    session.agent.set_option(THINKING, "low").unwrap();
    let astra = session.agent.set_option("model", "astra").unwrap();
    assert_eq!((ids(&astra), astra.option(THINKING).unwrap().current.as_str()), (vec!["default".into(), "low".into(), "max".into()], "low"), "kept, astra has it too");
    session.agent.set_option(THINKING, "max").unwrap();
    assert_eq!(session.agent.set_option("model", "sol").unwrap().option(THINKING).unwrap().current, "default", "sol has no max");
    assert!(session.agent.set_option(THINKING, "max").is_err());
    let plain = session.agent.set_option("model", "plain").unwrap();
    assert!(plain.option(THINKING).is_none());
    assert_eq!(plain.option("model").unwrap().current, "plain");
}

#[test]
fn a_list_without_levels_offers_the_usual_three_and_odd_levels_are_left_out() {
    let bare = json!({ "slug": "sol", "display_name": "Sol", "visibility": "list" });
    let odd = model("odd", json!([{ "effort": "low" }, { "effort": "low" }, { "effort": "default" }, { "effort": "" }, { "effort": "a\nb" }, { "effort": 3 }, { "effort": "x".repeat(500) }]));
    let session = begin(vec![bare, odd], vec![]);
    assert_eq!(ids(&session.agent.session()), ["default", "low", "medium", "high"]);
    assert_eq!(ids(&session.agent.set_option("model", "odd").unwrap()), ["default", "low"]);
}

#[test]
fn the_picked_level_is_sent_and_default_leaves_it_to_openai() {
    let session = begin(vec![model("sol", levels(&["low", "high"]))], vec![text_reply("a"), text_reply("b"), text_reply("c")]);
    session.turn();
    session.agent.set_option(THINKING, "high").unwrap();
    session.turn();
    session.agent.set_option(THINKING, "default").unwrap();
    session.turn();
    let auto = json!({ "summary": "auto" });
    assert_eq!(session.asked(), [auto.clone(), json!({ "summary": "auto", "effort": "high" }), auto]);
}

#[test]
fn refused_summaries_keep_the_level_and_a_refused_level_is_said_plainly() {
    let refuse = |param: &str| Reply::Status(400, json!({ "error": { "code": "unsupported_value", "param": param, "message": "no" } }).to_string());
    let session = begin(vec![model("sol", levels(&["high"]))], vec![refuse("reasoning.summary"), text_reply("a"), refuse("reasoning.effort")]);
    session.agent.set_option(THINKING, "high").unwrap();
    assert_eq!(session.turn().status, TurnStatus::Completed);
    let end = session.turn();
    assert_eq!(end.status, TurnStatus::Failed);
    assert!(end.message.clone().unwrap().contains("thinking level"), "{end:?}");
    let only_level = json!({ "effort": "high" });
    assert_eq!(session.asked(), [json!({ "summary": "auto", "effort": "high" }), only_level.clone(), only_level]);
}
