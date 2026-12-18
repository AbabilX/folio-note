use cairn_agent_protocol::{ToolCard, ToolStatus, cairn_tool_name};
use serde_json::Value;

const OUTPUT_LIMIT: usize = 20_000;

pub fn merge(card: &mut ToolCard, call: &Value) {
    if let Some(title) = call["title"].as_str().filter(|title| !title.is_empty()) {
        card.title = title.to_string();
    }
    if let Some(kind) = call["kind"].as_str() {
        card.kind = kind.to_string();
    }
    if let Some(status) = call["status"].as_str() {
        card.status = status_of(status);
    }
    if !call["rawInput"].is_null() {
        card.input = Some(call["rawInput"].clone());
    }
    let output = content_text(&call["content"]);
    if !output.is_empty() {
        card.output = clip(&output);
    } else if !call["rawOutput"].is_null() {
        card.output = clip(&raw_text(&call["rawOutput"]));
    }
    let names = names_of(call);
    card.cairn_tool = names.iter().find_map(|name| cairn_tool_name(name)).map(str::to_string).or(card.cairn_tool.take());
    if card.title.is_empty() {
        card.title = "Agent tool".into();
    }
    if card.kind.is_empty() {
        card.kind = "other".into();
    }
}

pub fn names_of(call: &Value) -> Vec<String> {
    let mut names: Vec<String> = ["title", "toolCallId"].iter().filter_map(|key| call[key].as_str().map(str::to_string)).collect();
    if let Some(meta) = call["_meta"].as_object() {
        for owner in meta.values() {
            let mcp = if owner["server_name"].is_null() { &owner["mcp"] } else { owner };
            if let (Some(server), Some(tool)) = (mcp["server_name"].as_str(), mcp["tool_name"].as_str()) {
                names.push(format!("{server}/{tool}"));
            }
        }
    }
    names
}

fn status_of(status: &str) -> ToolStatus {
    match status {
        "pending" => ToolStatus::Pending,
        "completed" => ToolStatus::Completed,
        "failed" => ToolStatus::Failed,
        _ => ToolStatus::Running,
    }
}

fn content_text(content: &Value) -> String {
    let parts: Vec<String> = content
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(|entry| match entry["type"].as_str() {
            Some("content") => block_text(&entry["content"]),
            Some("diff") => Some(format!("Edited {}", entry["path"].as_str().unwrap_or("a file"))),
            Some("terminal") => Some("Ran a command".to_string()),
            _ => None,
        })
        .collect();
    parts.join("\n")
}

pub fn block_text(block: &Value) -> Option<String> {
    match block["type"].as_str() {
        Some("text") => block["text"].as_str().map(str::to_string),
        Some("resource_link") => block["uri"].as_str().map(str::to_string),
        Some("resource") => block.pointer("/resource/text").and_then(Value::as_str).map(str::to_string),
        _ => None,
    }
}

fn raw_text(raw: &Value) -> String {
    match raw {
        Value::String(text) => text.clone(),
        other => serde_json::to_string_pretty(other).unwrap_or_default(),
    }
}

fn clip(text: &str) -> String {
    if text.len() <= OUTPUT_LIMIT {
        return text.to_string();
    }
    let cut = (0..=OUTPUT_LIMIT).rev().find(|index| text.is_char_boundary(*index)).unwrap_or(0);
    format!("{}…", &text[..cut])
}
