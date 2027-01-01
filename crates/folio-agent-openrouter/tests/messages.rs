use folio_agent_openrouter::{History, McpTool, chat_body, function_tools, kind_of, mcp_launch, user_message};
use folio_agent_protocol::{Attachment, AttachmentKind, McpServer};
use serde_json::json;

fn tool(name: &str, read_only: bool) -> McpTool {
    McpTool { name: name.into(), description: format!("{name} tool"), schema: json!({ "type": "object" }), read_only }
}

#[test]
fn mcp_tools_become_function_tools() {
    let tools = function_tools(&[tool("read_page", true)]);
    assert_eq!(tools[0]["type"], "function");
    assert_eq!(tools[0]["function"]["name"], "read_page");
    assert_eq!(tools[0]["function"]["parameters"]["type"], "object");
}

#[test]
fn tool_kinds_follow_the_folio_rules() {
    assert_eq!(kind_of(&tool("read_page", true)), "read");
    assert_eq!(kind_of(&tool("read_attachment", true)), "read");
    assert_eq!(kind_of(&tool("trash_node", false)), "delete");
    assert_eq!(kind_of(&tool("move_node", false)), "move");
    assert_eq!(kind_of(&tool("edit_page", false)), "edit");
    assert_eq!(kind_of(&tool("list_spaces", false)), "read");
}

#[test]
fn the_request_streams_with_usage_and_tools() {
    let body = chat_body("openai/gpt-5", "Be kind", &[user_message("hi", &[])], &function_tools(&[tool("grep", true)]), true);
    assert_eq!(body["model"], "openai/gpt-5");
    assert_eq!(body["stream"], true);
    assert_eq!(body["usage"]["include"], true);
    assert_eq!(body["messages"][0], json!({ "role": "system", "content": "Be kind" }));
    assert_eq!(body["messages"][1]["role"], "user");
    assert_eq!(body["tools"][0]["function"]["name"], "grep");
}

#[test]
fn attachments_become_content_parts() {
    let image = Attachment { kind: AttachmentKind::Image, name: "a.png".into(), media_type: "image/png".into(), data: "iVBORw0K".into() };
    let paste = Attachment { kind: AttachmentKind::Text, name: "notes".into(), media_type: "text/plain".into(), data: "long text".into() };
    let pdf = Attachment { kind: AttachmentKind::Pdf, name: "b.pdf".into(), media_type: "application/pdf".into(), data: "JVBERi0=".into() };
    let message = user_message("look", &[image, paste, pdf]);
    let parts = message["content"].as_array().unwrap();
    assert_eq!(parts[0]["text"], "Attached image: a.png");
    assert_eq!(parts[1]["image_url"]["url"], "data:image/png;base64,iVBORw0K");
    assert!(parts[2]["text"].as_str().unwrap().contains("<pasted_text"));
    assert_eq!(parts[3]["type"], "file");
    assert_eq!(parts[3]["file"]["file_data"], "data:application/pdf;base64,JVBERi0=");
    assert_eq!(parts[4], json!({ "type": "text", "text": "look" }));
    assert_eq!(user_message("plain", &[])["content"], "plain");
}

#[test]
fn old_exchanges_are_dropped_whole_when_the_history_is_too_long() {
    let mut history = History::default();
    history.messages.push(user_message(&"a".repeat(100), &[]));
    history.messages.push(json!({ "role": "assistant", "content": null, "tool_calls": [{ "id": "c1" }] }));
    history.messages.push(json!({ "role": "tool", "tool_call_id": "c1", "content": "b".repeat(100) }));
    history.messages.push(user_message("second", &[]));
    let all = history.request_messages(10_000);
    assert_eq!(all.len(), 4);
    let trimmed = history.request_messages(150);
    assert_eq!(trimmed.len(), 1);
    assert_eq!(trimmed[0]["content"], "second");
}

#[test]
fn history_survives_a_restart_without_binary_attachments() {
    let dir = std::env::temp_dir().join(format!("folio-or-history-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    let mut history = History::load_or_new(&dir, None);
    assert!(!history.session_id.is_empty());
    let image = Attachment { kind: AttachmentKind::Image, name: "a.png".into(), media_type: "image/png".into(), data: "iVBORw0K".into() };
    history.messages.push(user_message("see", &[image]));
    history.save(&dir).unwrap();
    let again = History::load_or_new(&dir, Some(&history.session_id));
    assert_eq!(again.messages.len(), 1);
    let text = again.messages[0].to_string();
    assert!(!text.contains("iVBORw0K"), "{text}");
    assert!(text.contains("a.png"));
    let fresh = History::load_or_new(&dir, Some("another"));
    assert!(fresh.messages.is_empty());
    assert_ne!(fresh.session_id, history.session_id);
}

#[test]
fn the_notes_server_gets_no_key_in_args_or_env() {
    let server = McpServer { name: "folio".into(), command: "/bin/folio-mcp".into(), args: vec!["--data-dir".into(), "/x".into()] };
    let spec = mcp_launch(&server, std::path::Path::new("/tmp"));
    assert_eq!(spec.args, vec!["--data-dir", "/x"]);
    let everything = format!("{:?}{:?}", spec.args, spec.env);
    assert!(!everything.contains("sk-or"));
    assert!(spec.env.iter().all(|(name, _)| !name.contains("KEY") && !name.contains("TOKEN")));
}

#[test]
fn tool_calls_cut_short_by_stop_get_an_answer_before_the_next_message() {
    let mut history = History::default();
    history.messages.push(user_message("go", &[]));
    history.messages.push(json!({ "role": "assistant", "content": null, "tool_calls": [{ "id": "c1" }, { "id": "c2" }] }));
    history.messages.push(json!({ "role": "tool", "tool_call_id": "c1", "content": "done" }));
    history.close_open_tool_calls();
    assert_eq!(history.messages.len(), 4);
    assert_eq!(history.messages[3]["tool_call_id"], "c2");
    assert_eq!(history.messages[3]["role"], "tool");
    history.close_open_tool_calls();
    assert_eq!(history.messages.len(), 4);
}

#[test]
fn a_very_long_thread_is_trimmed_in_memory_and_on_disk() {
    let mut history = History::default();
    for index in 0..40 {
        history.messages.push(user_message(&format!("{index} {}", "x".repeat(100_000)), &[]));
    }
    history.trim_to(1_000_000);
    assert!(history.messages.len() < 12);
    assert!(history.messages.last().unwrap()["content"].as_str().unwrap().starts_with("39 "));
}
