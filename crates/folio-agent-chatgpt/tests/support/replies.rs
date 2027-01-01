//! Streams as the Responses API writes them.
use super::server::Reply;
use serde_json::{Value, json};

pub fn completed() -> Value {
    json!({ "type": "response.completed", "response": { "usage": { "input_tokens": 10, "output_tokens": 2 } } })
}

pub fn text_events(text: &str) -> Vec<Value> {
    vec![
        json!({ "type": "response.created", "response": {} }),
        json!({ "type": "response.output_item.added", "item": { "type": "message", "id": "msg_1" } }),
        json!({ "type": "response.output_text.delta", "item_id": "msg_1", "delta": text }),
        json!({ "type": "response.output_item.done", "item": { "type": "message", "id": "msg_1", "role": "assistant", "phase": "final_answer", "content": [{ "type": "output_text", "text": text }] } }),
        completed(),
    ]
}

pub fn text_reply(text: &str) -> Reply {
    Reply::Stream(text_events(text))
}

pub fn call_item(id: &str, name: &str, arguments: &str) -> Value {
    json!({ "type": "function_call", "id": format!("fc_{id}"), "call_id": id, "namespace": "folio", "name": name, "arguments": arguments })
}

pub fn tool_reply(id: &str, name: &str, arguments: &str) -> Reply {
    Reply::Stream(vec![
        json!({ "type": "response.reasoning_summary_text.delta", "item_id": "rs_1", "summary_index": 0, "delta": "Looking" }),
        json!({ "type": "response.output_item.done", "item": { "type": "reasoning", "id": "rs_1", "summary": [], "encrypted_content": format!("sealed-{id}") } }),
        json!({ "type": "response.output_item.done", "item": call_item(id, name, arguments) }),
        completed(),
    ])
}

pub fn failed(code: &str) -> Reply {
    Reply::Stream(vec![json!({ "type": "response.failed", "response": { "error": { "code": code, "message": "secret server words" } } })])
}

pub fn search_item(action: Value) -> Value {
    json!({ "type": "web_search_call", "id": "ws_1", "status": "completed", "action": action })
}

pub fn done(item: Value) -> Value {
    json!({ "type": "response.output_item.done", "item": item })
}
