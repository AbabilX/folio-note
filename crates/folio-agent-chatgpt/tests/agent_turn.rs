mod support;

use folio_agent_chatgpt::{ChatGptConfig, start_chatgpt};
use folio_agent_openrouter::ToolAgent;
use folio_agent_protocol::*;
use serde_json::{Value, json};
use std::path::PathBuf;
use std::sync::{Arc, mpsc};
use std::time::Duration;
use support::replies::*;
use support::server::{FakeOpenAi, Reply};
use support::*;

struct Harness {
    agent: ToolAgent,
    events: mpsc::Receiver<AgentEvent>,
    server: FakeOpenAi,
    dir: PathBuf,
}

fn config(server: &FakeOpenAi, dir: &PathBuf, mode: AccessMode) -> ChatGptConfig {
    let log = dir.join("mcp-calls.log").to_string_lossy().into_owned();
    ChatGptConfig {
        addresses: addresses(server),
        data_dir: dir.clone(),
        system_prompt: "You help with notes".into(),
        work_dir: dir.clone(),
        mcp_server: McpServer { name: "folio".into(), command: env!("CARGO_BIN_EXE_folio-fake-mcp-for-chatgpt").into(), args: vec!["--log".into(), log] },
        resume: None,
        rewind_at: None,
        access: SharedAccess::new(mode),
    }
}

fn open(server: FakeOpenAi, config: ChatGptConfig) -> Result<Harness, String> {
    let (sender, events) = mpsc::channel();
    let dir = config.data_dir.clone();
    let agent = start_chatgpt(config, Arc::new(move |event| drop(sender.send(event))))?;
    Ok(Harness { agent, events, server, dir })
}

/// With a `read_attachment` tool that gives a picture.
fn begin_with_pictures(replies: Vec<Reply>) -> Harness {
    let (server, dir) = (FakeOpenAi::start(), data_dir());
    sign_in(&chatgpt(&server, &dir), &server).unwrap();
    server.change(|script| script.replies = replies.into());
    let mut config = config(&server, &dir, AccessMode::Manual);
    config.mcp_server.args.push("--pictures".into());
    open(server, config).unwrap()
}

fn begin(mode: AccessMode, replies: Vec<Reply>) -> Harness {
    let (server, dir) = (FakeOpenAi::start(), data_dir());
    sign_in(&chatgpt(&server, &dir), &server).unwrap();
    server.change(|script| script.replies = replies.into());
    let config = config(&server, &dir, mode);
    open(server, config).unwrap()
}

impl Harness {
    fn until(&self, done: impl Fn(&AgentEvent) -> bool) -> Vec<AgentEvent> {
        let mut seen = Vec::new();
        loop {
            seen.push(self.events.recv_timeout(Duration::from_secs(15)).unwrap_or_else(|_| panic!("nothing after {seen:?}")));
            if done(seen.last().unwrap()) {
                return seen;
            }
        }
    }

    fn turn(&self, text: &str) -> (TurnEnd, Vec<AgentEvent>) {
        self.agent.prompt(text).unwrap();
        self.finish()
    }

    fn finish(&self) -> (TurnEnd, Vec<AgentEvent>) {
        let events = self.until(|event| matches!(event, AgentEvent::TurnEnded { .. }));
        let Some(AgentEvent::TurnEnded { end }) = events.last().cloned() else { panic!() };
        (end, events)
    }

    fn bodies(&self) -> Vec<Value> {
        self.server.seen("/v1/responses").iter().map(|seen| serde_json::from_str(&seen.body).unwrap()).collect()
    }

    fn tools_run(&self) -> Vec<String> {
        std::fs::read_to_string(self.dir.join("mcp-calls.log")).unwrap_or_default().lines().map(str::to_string).collect()
    }
}

#[test]
fn a_tool_round_streams_and_gives_the_sealed_reasoning_back() {
    let harness = begin(AccessMode::Manual, vec![tool_reply("c1", "read_page", r#"{"page_id":7}"#), text_reply("Done")]);
    let session = harness.agent.session();
    assert_eq!((session.agent.as_str(), session.options[0].current.as_str(), session.access_modes.len()), ("chatgpt", "sol", 5));
    assert!(session.prompt_support.images && session.prompt_support.pdfs);
    let (end, events) = harness.turn("read page 7");
    assert_eq!((end.status, end.steps), (TurnStatus::Completed, 1));
    assert!(events.iter().any(|event| matches!(event, AgentEvent::ThoughtDelta { text, .. } if text == "Looking")));
    assert!(events.iter().any(|event| matches!(event, AgentEvent::MessageDelta { text, .. } if text == "Done")));
    assert_eq!(harness.tools_run(), ["read_page"]);
    let input = harness.bodies()[1]["input"].clone();
    assert_eq!(input[1]["encrypted_content"], "sealed-c1");
    assert_eq!(input[2]["call_id"], "c1");
    assert_eq!(input[3]["type"], "function_call_output");
    assert!(input[3]["output"].as_str().unwrap().contains("read_page ran"));
}

#[test]
fn chatgpt_sees_a_picture_from_a_note() {
    let harness = begin_with_pictures(vec![tool_reply("c1", "read_attachment", r#"{"bytes":4000}"#), text_reply("A cat"), text_reply("Still a cat")]);
    let (end, events) = harness.turn("what is on the picture?");
    assert_eq!(end.status, TurnStatus::Completed);
    let output = harness.bodies()[1]["input"][3].clone();
    assert_eq!((output["type"].as_str(), output["call_id"].as_str()), (Some("function_call_output"), Some("c1")));
    assert_eq!(output["output"][0], json!({ "type": "input_text", "text": "# cat.png" }));
    assert_eq!(output["output"][1]["type"], "input_image");
    assert!(output["output"][1]["image_url"].as_str().unwrap().starts_with("data:image/png;base64,iVBORw0KGgo"));
    assert_eq!(output["output"].as_array().unwrap().len(), 2);

    let card = events.iter().rev().find_map(|event| if let AgentEvent::Tool { tool } = event { Some(tool.clone()) } else { None }).unwrap();
    assert_eq!((card.status, card.output.as_str()), (ToolStatus::Completed, "# cat.png"));
    assert!(!format!("{events:?}").contains("iVBOR"));
    let saved = std::fs::read_to_string(harness.dir.join("chatgpt-history.json")).unwrap();
    assert!(!saved.contains("iVBOR") && saved.contains("no longer available"));

    harness.turn("and now?");
    assert!(harness.bodies()[2]["input"].to_string().contains("iVBOR"), "it stays visible while the thread is open");
}

#[test]
fn a_broken_or_far_too_big_picture_is_left_out() {
    for arguments in [r#"{"broken":true}"#, r#"{"bytes":8000000}"#] {
        let harness = begin_with_pictures(vec![tool_reply("c1", "read_attachment", arguments), text_reply("ok")]);
        assert_eq!(harness.turn("look").0.status, TurnStatus::Completed);
        assert_eq!(harness.bodies()[1]["input"][3]["output"], "# cat.png\n[image content left out]");
    }
}

#[test]
fn a_model_that_takes_no_pictures_says_so_plainly() {
    let refused = r#"{"error":{"code":"subscription_sharing_unsupported_capability","param":"input"}}"#;
    let harness = begin_with_pictures(vec![tool_reply("c1", "read_attachment", "{}"), Reply::Status(400, refused.into())]);
    let (end, _) = harness.turn("look");
    assert_eq!(end.status, TurnStatus::Failed);
    assert!(end.message.unwrap().contains("Pick another model"));
}

#[test]
fn every_access_mode_holds_for_every_kind_of_tool() {
    for mode in ACCESS_MODES {
        for name in ["read_page", "edit_page", "trash_node"] {
            let harness = begin(mode, vec![tool_reply("c1", name, "{}"), text_reply("ok")]);
            harness.agent.prompt("go").unwrap();
            let expected = decide_tool(mode, "edit", Some(name), Some(&json!({})));
            if expected == ToolDecision::Ask {
                let asked = harness.until(|event| matches!(event, AgentEvent::PermissionRequested { .. }));
                assert!(harness.tools_run().is_empty(), "{mode:?} {name} ran before the answer");
                let Some(AgentEvent::PermissionRequested { request }) = asked.last() else { panic!() };
                harness.agent.answer_permission(&request.request_id, "reject_once").unwrap();
            }
            harness.finish();
            assert_eq!(!harness.tools_run().is_empty(), expected == ToolDecision::Allow, "{mode:?} {name}");
        }
    }
}

#[test]
fn made_up_tools_and_broken_arguments_reach_no_tool() {
    let harness = begin(AccessMode::Bypass, vec![tool_reply("c1", "rm_rf", "{}"), tool_reply("c2", "edit_page", "[1]"), tool_reply("c3", "edit_page", "{oops"), text_reply("sorry")]);
    assert_eq!(harness.turn("go").0.status, TurnStatus::Completed);
    assert!(harness.tools_run().is_empty());
}

#[test]
fn a_conversation_goes_on_after_a_restart_and_can_be_rewound() {
    let harness = begin(AccessMode::Manual, vec![text_reply("One"), text_reply("Two"), text_reply("Three"), text_reply("Again")]);
    let (_, events) = harness.turn("first");
    let first = events.iter().find_map(|event| if let AgentEvent::Checkpoint { id } = event { Some(id.clone()) } else { None }).unwrap();
    harness.turn("second");
    let session = harness.agent.session().session_id.unwrap();
    assert!(session.starts_with("gpt-"), "{session}");
    harness.agent.shutdown();
    assert!(harness.dir.join("chatgpt-history.json").exists());

    let Harness { server, dir, .. } = harness;
    let resumed = ChatGptConfig { resume: Some(session.clone()), ..config(&server, &dir, AccessMode::Manual) };
    let harness = open(server, resumed).unwrap();
    harness.turn("third");
    let text = harness.bodies()[2]["input"].to_string();
    assert!(text.contains("first") && text.contains("Two") && text.contains("third"), "{text}");

    let Harness { server, dir, .. } = harness;
    let rewound = ChatGptConfig { resume: Some(session.clone()), rewind_at: Some(first), ..config(&server, &dir, AccessMode::Manual) };
    let harness = open(server, rewound).unwrap();
    assert_ne!(harness.agent.session().session_id.unwrap(), session);
    harness.turn("second, better");
    let text = harness.bodies()[3]["input"].to_string();
    assert!(text.contains("One") && text.contains("better") && !text.contains("Two") && !text.contains("folio_turn"), "{text}");
}

#[test]
fn a_reply_that_never_ends_its_line_is_given_up() {
    let harness = begin(AccessMode::Manual, vec![Reply::Raw("data: ".to_string() + &"x".repeat(70 * 1024 * 1024))]);
    let (end, _) = harness.turn("hi");
    assert_eq!(end.status, TurnStatus::Failed);
    assert!(end.message.unwrap().contains("stopped halfway"));
}

#[test]
fn stop_ends_the_turn_and_sends_nothing_more() {
    let hang = Reply::Hang(vec![json!({ "type": "response.output_text.delta", "delta": "Thinking" })]);
    let harness = begin(AccessMode::Manual, vec![hang, text_reply("next")]);
    harness.agent.prompt("long").unwrap();
    harness.until(|event| matches!(event, AgentEvent::MessageDelta { .. }));
    harness.agent.cancel().unwrap();
    assert_eq!(harness.finish().0.status, TurnStatus::Cancelled);
    assert_eq!(harness.turn("again").0.status, TurnStatus::Completed);
    assert_eq!(harness.bodies().len(), 2);
}

#[test]
fn a_token_that_stops_working_in_a_turn_is_renewed_once() {
    let harness = begin(AccessMode::Manual, vec![tool_reply("c1", "read_page", "{}"), text_reply("Done")]);
    harness.server.change(|script| script.round = 5);
    let saved = saved_text(&harness.dir).replace("refresh-1", "refresh-5");
    std::fs::write(harness.dir.join("chatgpt.json"), saved).unwrap();
    assert_eq!(harness.turn("go").0.status, TurnStatus::Completed);
    let used: Vec<String> = harness.server.seen("/v1/responses").into_iter().map(|seen| seen.auth).collect();
    assert_eq!(used, ["Bearer access-1", "Bearer access-6", "Bearer access-6"]);
}

#[test]
fn a_session_ended_elsewhere_becomes_a_sign_in_card() {
    let harness = begin(AccessMode::Manual, vec![]);
    harness.server.change(|script| (script.refuse_every_token, script.refresh) = (true, Some((400, r#"{"error":"invalid_grant"}"#.into()))));
    let (end, events) = harness.turn("hi");
    assert!(events.iter().any(|event| matches!(event, AgentEvent::SetupNeeded { issue } if issue.kind == SetupKind::SignIn)));
    assert!(end.message.unwrap().contains("Sign in again"));
    assert_eq!(harness.server.seen("/v1/responses").len(), 1);
}

#[test]
fn usage_limits_are_told_at_once_with_a_way_to_manage_them() {
    let limit = || r#"{"error":{"code":"subscription_sharing_usage_limit_exceeded","message":"secret server words"}}"#.to_string();
    for reply in [Reply::Status(429, limit()), failed("subscription_sharing_usage_limit_exceeded")] {
        let harness = begin(AccessMode::Manual, vec![reply]);
        let (end, events) = harness.turn("hi");
        assert_eq!(end.status, TurnStatus::Failed);
        assert!(events.iter().any(|event| matches!(event, AgentEvent::SetupNeeded { issue } if issue.action.as_deref() == Some("manage_usage"))), "{events:?}");
        assert_eq!(harness.bodies().len(), 1, "a limit is not tried again");
        assert!(!format!("{events:?}").contains("secret server words"));
    }
}

#[test]
fn a_model_without_summaries_is_asked_again_without_them() {
    let refused = r#"{"error":{"code":"unsupported_parameter","param":"reasoning.summary","message":"no"}}"#;
    let harness = begin(AccessMode::Manual, vec![Reply::Status(400, refused.into()), text_reply("Hello"), text_reply("Again")]);
    assert_eq!(harness.turn("hi").0.status, TurnStatus::Completed);
    harness.turn("more");
    let asked: Vec<bool> = harness.bodies().iter().map(|body| body.get("reasoning").is_some()).collect();
    assert_eq!(asked, [true, false, false]);
}

#[test]
fn no_token_is_ever_in_an_event_or_in_the_conversation_file() {
    let echo = r#"{"error":{"code":"access-1","message":"Bearer access-1 refresh-1"},"detail":"access-1"}"#;
    let harness = begin(AccessMode::Manual, vec![tool_reply("c1", "read_page", "{}"), Reply::Status(400, echo.into())]);
    let (_, events) = harness.turn("hi");
    let history = std::fs::read_to_string(harness.dir.join("chatgpt-history.json")).unwrap();
    for text in [format!("{events:?}"), history] {
        assert!(!text.contains("access-1") && !text.contains("refresh-1"), "{text}");
    }
}

#[test]
fn signed_out_no_session_starts_and_a_gone_model_is_replaced() {
    let (server, dir) = (FakeOpenAi::start(), data_dir());
    let settings = config(&server, &dir, AccessMode::Manual);
    assert!(start_chatgpt(settings, Arc::new(|_| {})).err().unwrap().contains("Sign in"));
    let account = chatgpt(&server, &dir);
    sign_in(&account, &server).unwrap();
    account.set_model("gone").unwrap();
    let settings = config(&server, &dir, AccessMode::Manual);
    let harness = open(server, settings).unwrap();
    assert_eq!(harness.agent.session().options[0].current, "sol");
    harness.server.change(|script| script.models = (503, String::new()));
    let Harness { server, dir, .. } = harness;
    let settings = config(&server, &dir, AccessMode::Manual);
    assert_eq!(open(server, settings).unwrap().agent.session().options[0].current, "gone");
}
