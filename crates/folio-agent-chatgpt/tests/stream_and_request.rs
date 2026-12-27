use folio_agent_chatgpt::{ReplyStream, request_body};
use folio_agent_openrouter::{McpTool, ReplyReader, StreamPiece, assistant_message, tool_message, user_message};
use folio_agent_protocol::{Attachment, AttachmentKind};
use serde_json::{Value, json};

fn feed(events: &[Value]) -> (Vec<StreamPiece>, Box<ReplyStream>) {
    let mut reader = Box::new(ReplyStream::default());
    let pieces = events.iter().flat_map(|event| reader.feed_line(&format!("data: {event}"))).collect();
    (pieces, reader)
}

fn done(item: Value) -> Value {
    json!({ "type": "response.output_item.done", "item": item })
}

#[test]
fn text_thoughts_calls_and_usage_are_read() {
    let call = json!({ "type": "function_call", "call_id": "c1", "namespace": "folio", "name": "read_page", "arguments": "{}" });
    let sealed = json!({ "type": "reasoning", "id": "rs", "summary": [], "encrypted_content": "sealed" });
    let (pieces, reader) = feed(&[
        json!({ "type": "response.reasoning_summary_part.added", "summary_index": 0 }),
        json!({ "type": "response.reasoning_summary_text.delta", "delta": "One" }),
        json!({ "type": "response.reasoning_summary_part.added", "summary_index": 1 }),
        json!({ "type": "response.output_text.delta", "delta": "Hi" }),
        done(sealed.clone()),
        done(call.clone()),
        done(json!({ "type": "web_search_call" })),
        json!({ "type": "response.completed", "response": { "usage": { "input_tokens": 7, "output_tokens": 3 } } }),
    ]);
    assert_eq!(pieces, [StreamPiece::Reasoning("One".into()), StreamPiece::Reasoning("\n\n".into()), StreamPiece::Text("Hi".into())]);
    let reply = reader.finish();
    assert_eq!((reply.text.as_str(), reply.tool_calls[0].id.as_str(), reply.tool_calls[0].name.as_str()), ("Hi", "c1", "read_page"));
    assert_eq!(reply.output_items, [sealed, call]);
    assert_eq!(reply.usage.unwrap().prompt_tokens, 7);
    assert_eq!(reply.error, None);
}

#[test]
fn a_reply_that_did_not_complete_runs_no_tool() {
    let call = done(json!({ "type": "function_call", "call_id": "c1", "name": "trash_node", "arguments": "{}" }));
    let ends = [
        vec![call.clone()],
        vec![call.clone(), json!({ "type": "response.failed", "response": { "error": { "code": "server_error" } } })],
        vec![call.clone(), json!({ "type": "error", "code": "server_error", "message": "x" })],
        vec![call.clone(), json!({ "type": "response.incomplete", "response": { "incomplete_details": { "reason": "other" } } })],
    ];
    for events in ends {
        let reply = feed(&events).1.finish();
        assert!(reply.error.is_some() && reply.tool_calls.is_empty() && reply.output_items.is_empty(), "{events:?}");
    }
    let cut = feed(&[json!({ "type": "response.output_text.delta", "delta": "Half" }), call, json!({ "type": "response.incomplete", "response": { "incomplete_details": { "reason": "max_output_tokens" } } })]).1.finish();
    assert_eq!((cut.text.as_str(), cut.finish_reason.as_deref(), cut.error), ("Half", Some("length"), None));
    assert!(cut.tool_calls.is_empty());
    let nameless = done(json!({ "type": "function_call", "name": "read_page", "arguments": "{}" }));
    assert!(feed(&[nameless, json!({ "type": "response.completed", "response": {} })]).1.finish().error.is_some());
}

#[test]
fn a_tool_of_another_namespace_is_not_taken_for_a_folio_tool() {
    let call = json!({ "type": "function_call", "call_id": "c1", "namespace": "shell", "name": "read_page", "arguments": "{}" });
    let reply = feed(&[done(call), json!({ "type": "response.completed", "response": {} })]).1.finish();
    assert_eq!(reply.tool_calls[0].name, "shell.read_page");
}

#[test]
fn strange_lines_do_no_harm_and_a_flood_is_noticed() {
    let mut reader = ReplyStream::default();
    for line in ["", ": ping", "data: {", "data: 7", "data: [DONE]", "event: x", "data: {\"type\":5}"] {
        assert!(reader.feed_line(line).is_empty());
    }
    let long = json!({ "type": "response.output_text.delta", "delta": "x".repeat(1_000_000) });
    for _ in 0..5 {
        reader.feed_line(&format!("data: {long}"));
    }
    assert!(reader.too_big());
}

#[test]
fn the_request_has_only_what_the_plan_allows() {
    let image = Attachment { kind: AttachmentKind::Image, name: "a.png".into(), media_type: "image/png".into(), data: "iVBORw0K".into() };
    let pdf = Attachment { kind: AttachmentKind::Pdf, name: "b.pdf".into(), media_type: "application/pdf".into(), data: "JVBERi0=".into() };
    let items = vec![json!({ "type": "reasoning", "id": "rs", "encrypted_content": "sealed" }), json!({ "type": "function_call", "call_id": "c1", "name": "read_page", "namespace": "folio", "arguments": "{}" })];
    let mut asked = json!({ "role": "assistant", "content": null, "tool_calls": [{ "id": "c1" }] });
    asked["output_items"] = json!(items);
    let mut first = user_message("look", &[image, pdf]);
    first["folio_turn"] = json!("t-1");
    let cut = json!({ "role": "assistant", "content": "Half" });
    let messages = [first, asked, tool_message("c1", "page text"), cut, user_message("go on", &[])];
    let tool = McpTool { name: "read_page".into(), description: "Read".into(), schema: json!({ "type": "object" }), read_only: true };
    let body = request_body("sol", None, "Be kind", &messages, &[tool]);

    let mut fields: Vec<&str> = body.as_object().unwrap().keys().map(String::as_str).collect();
    fields.sort_unstable();
    assert_eq!(fields, ["input", "instructions", "model", "reasoning", "store", "stream", "tools"]);
    assert_eq!((&body["store"], &body["stream"], &body["instructions"]), (&json!(false), &json!(true), &json!("Be kind")));
    assert_eq!(body["tools"][0]["type"], "namespace");
    assert_eq!(body["tools"][0]["name"], "folio");
    assert_eq!(body["tools"][0]["tools"][0], json!({ "type": "function", "name": "read_page", "description": "Read", "parameters": { "type": "object" }, "strict": false }));
    assert_eq!(
        body["input"],
        json!([
            { "role": "user", "content": [
                { "type": "input_text", "text": "Attached image: a.png" },
                { "type": "input_image", "image_url": "data:image/png;base64,iVBORw0K" },
                { "type": "input_file", "filename": "b.pdf", "file_data": "data:application/pdf;base64,JVBERi0=" },
                { "type": "input_text", "text": "look" },
            ] },
            items[0],
            items[1],
            { "type": "function_call_output", "call_id": "c1", "output": "page text" },
            { "role": "assistant", "content": "Half" },
            { "role": "user", "content": "go on" },
        ])
    );
}

#[test]
fn the_shared_history_keeps_the_items_of_a_reply() {
    let (_, reader) = feed(&[done(json!({ "type": "message", "id": "m", "phase": "commentary" })), json!({ "type": "response.completed", "response": {} })]);
    let message = assistant_message(&reader.finish());
    assert_eq!(message["output_items"][0]["phase"], "commentary");
}
