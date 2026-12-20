use crate::history::without_turn_tag;
use crate::stream::Completion;
use folio_agent_protocol::{Attachment, AttachmentKind};
use serde_json::{Value, json};

fn parts_of(attachment: &Attachment) -> Vec<Value> {
    let data_url = format!("data:{};base64,{}", attachment.media_type, attachment.data);
    match attachment.kind {
        AttachmentKind::Image => vec![
            json!({ "type": "text", "text": format!("Attached image: {}", attachment.name) }),
            json!({ "type": "image_url", "image_url": { "url": data_url } }),
        ],
        AttachmentKind::Pdf => vec![json!({ "type": "file", "file": { "filename": attachment.name, "file_data": data_url } })],
        AttachmentKind::Text => {
            let text = format!("<pasted_text name=\"{}\">\n{}\n</pasted_text>", attachment.name.replace('"', "'"), attachment.data);
            vec![json!({ "type": "text", "text": text })]
        }
    }
}

pub fn user_message(text: &str, attachments: &[Attachment]) -> Value {
    if attachments.is_empty() {
        return json!({ "role": "user", "content": text });
    }
    let mut parts: Vec<Value> = attachments.iter().flat_map(parts_of).collect();
    parts.push(json!({ "type": "text", "text": text }));
    json!({ "role": "user", "content": parts })
}

pub fn assistant_message(completion: &Completion) -> Value {
    let content = if completion.text.is_empty() { Value::Null } else { Value::String(completion.text.clone()) };
    let mut message = json!({ "role": "assistant", "content": content });
    if !completion.tool_calls.is_empty() {
        let calls: Vec<Value> = completion
            .tool_calls
            .iter()
            .map(|call| json!({ "id": call.id, "type": "function", "function": { "name": call.name, "arguments": call.arguments } }))
            .collect();
        message["tool_calls"] = Value::Array(calls);
    }
    message
}

pub fn tool_message(call_id: &str, text: &str) -> Value {
    json!({ "role": "tool", "tool_call_id": call_id, "content": text })
}

pub fn chat_body(model: &str, system_prompt: &str, messages: &[Value], tools: &[Value]) -> Value {
    let mut all = vec![json!({ "role": "system", "content": system_prompt })];
    all.extend(messages.iter().map(without_turn_tag));
    let mut body = json!({ "model": model, "messages": all, "stream": true, "usage": { "include": true } });
    if !tools.is_empty() {
        body["tools"] = Value::Array(tools.to_vec());
        body["tool_choice"] = json!("auto");
    }
    body
}
