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
    if !completion.output_items.is_empty() {
        message["output_items"] = Value::Array(completion.output_items.clone());
    }
    message
}

pub fn tool_message(call_id: &str, text: &str) -> Value {
    json!({ "role": "tool", "tool_call_id": call_id, "content": text })
}

/// Pictures are kept like attached ones, so the same rules hold for them.
pub fn tool_message_with_pictures(call_id: &str, text: &str, pictures: &[String]) -> Value {
    if pictures.is_empty() {
        return tool_message(call_id, text);
    }
    let mut parts = vec![json!({ "type": "text", "text": text })];
    parts.extend(pictures.iter().map(|url| json!({ "type": "image_url", "image_url": { "url": url } })));
    json!({ "role": "tool", "tool_call_id": call_id, "content": parts })
}

/// A tool answer as plain text, and its pictures taken out of it.
fn split_tool_pictures(message: &Value) -> (Value, Vec<Value>) {
    let parts = message["content"].as_array().filter(|_| message["role"] == "tool");
    let Some(parts) = parts else { return (message.clone(), Vec::new()) };
    let (pictures, texts): (Vec<Value>, Vec<Value>) = parts.iter().cloned().partition(|part| part["type"] == "image_url");
    let mut answer = message.clone();
    answer["content"] = texts.iter().filter_map(|part| part["text"].as_str()).collect::<Vec<_>>().join("\n").into();
    (answer, pictures)
}

/// Chat completions takes pictures only from the user. So those of tools follow
/// the last tool answer in a user message, when the model can see at all.
fn with_pictures_from_user(messages: &[Value], sees_pictures: bool) -> Vec<Value> {
    let mut all = Vec::new();
    let mut waiting: Vec<Value> = Vec::new();
    for message in messages {
        if message["role"] != "tool" && !waiting.is_empty() {
            all.push(pictures_message(&mut waiting));
        }
        let (mut answer, pictures) = split_tool_pictures(message);
        if sees_pictures {
            waiting.extend(pictures);
        } else if !pictures.is_empty() {
            answer["content"] = format!("{}\n[This model cannot see the picture]", answer["content"].as_str().unwrap_or_default()).into();
        }
        all.push(answer);
    }
    if !waiting.is_empty() {
        all.push(pictures_message(&mut waiting));
    }
    all
}

fn pictures_message(pictures: &mut Vec<Value>) -> Value {
    let mut parts = vec![json!({ "type": "text", "text": "The pictures from the tool answers above:" })];
    parts.append(pictures);
    json!({ "role": "user", "content": parts })
}

pub fn chat_body(model: &str, system_prompt: &str, messages: &[Value], tools: &[Value], sees_pictures: bool) -> Value {
    let messages: Vec<Value> = messages.iter().map(without_turn_tag).collect();
    let mut all = vec![json!({ "role": "system", "content": system_prompt })];
    all.extend(with_pictures_from_user(&messages, sees_pictures));
    let mut body = json!({ "model": model, "messages": all, "stream": true, "usage": { "include": true } });
    if !tools.is_empty() {
        body["tools"] = Value::Array(tools.to_vec());
        body["tool_choice"] = json!("auto");
    }
    body
}
