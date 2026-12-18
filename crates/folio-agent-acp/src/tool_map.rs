use crate::tool_names::{decoded_fields, mcp_call, names_of, schema_lookup};
use crate::tool_paths::{home_dir, tidy_input, tidy_title};
use folio_agent_protocol::{FOLIO_READ_TOOLS, ToolCard, ToolStatus, folio_tool_name, is_notes_server};
use serde_json::Value;

const OUTPUT_LIMIT: usize = 20_000;

fn folio_kind(tool: &str) -> &'static str {
    if FOLIO_READ_TOOLS.contains(&tool) {
        return "read";
    }
    if tool == "trash_node" {
        return "delete";
    }
    if tool == "move_node" {
        return "move";
    }
    "edit"
}

fn locations_of(call: &Value) -> Vec<String> {
    call["locations"].as_array().into_iter().flatten().filter_map(|spot| spot["path"].as_str().map(str::to_string)).collect()
}

fn merge_input(card: &mut ToolCard, call: &Value) {
    match mcp_call(call) {
        Some(mcp) => card.input = mcp.args.or(card.input.take()),
        None if !call["rawInput"].is_null() => card.input = Some(decoded_fields(&call["rawInput"])),
        None if !call["args"].is_null() => card.input = Some(decoded_fields(&call["args"])),
        None => {}
    }
}

pub fn merge(card: &mut ToolCard, call: &Value) {
    let home = home_dir();
    if let Some(title) = call["title"].as_str().filter(|title| !title.is_empty()) {
        card.title = tidy_title(title, &locations_of(call), home.as_deref());
    }
    if let Some(kind) = call["kind"].as_str() {
        card.kind = kind.to_string();
    }
    if let Some(status) = call["status"].as_str() {
        card.status = status_of(status);
    }
    merge_input(card, call);
    let output = content_text(&call["content"]);
    if !output.is_empty() {
        card.output = clip(&output);
    } else if !call["rawOutput"].is_null() {
        card.output = clip(&raw_text(&call["rawOutput"]));
    }
    if let Some(lookup) = schema_lookup(call) {
        let owner = if is_notes_server(&lookup.server) { "Folio Note".to_string() } else { lookup.server };
        card.title = format!("Looked up {owner} tool · {}", lookup.tool);
        card.kind = "read".into();
        card.input = None;
        card.folio_tool = None;
        return;
    }
    let names = names_of(call);
    card.folio_tool = names.iter().find_map(|name| folio_tool_name(name)).map(str::to_string).or(card.folio_tool.take());
    match card.folio_tool.as_deref() {
        Some(folio) => card.kind = folio_kind(folio).into(),
        None => card.input = card.input.take().map(|input| tidy_input(&input, home.as_deref())),
    }
    if card.title.is_empty() {
        card.title = "Agent tool".into();
    }
    if card.kind.is_empty() {
        card.kind = "other".into();
    }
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
            Some("diff") => Some(format!("Edited {}", short_or_plain(entry["path"].as_str()))),
            Some("terminal") => Some("Ran a command".to_string()),
            _ => None,
        })
        .collect();
    parts.join("\n")
}

fn short_or_plain(path: Option<&str>) -> String {
    match path {
        Some(path) => crate::tool_paths::short_path(path, home_dir().as_deref()),
        None => "a file".into(),
    }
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

#[cfg(test)]
#[path = "tool_map_tests.rs"]
mod tests;
