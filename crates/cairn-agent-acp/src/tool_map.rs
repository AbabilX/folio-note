use cairn_agent_protocol::{CAIRN_READ_TOOLS, ToolCard, ToolStatus, cairn_tool_name};
use serde_json::Value;

const OUTPUT_LIMIT: usize = 20_000;

fn mcp_wrapper(call: &Value) -> Option<(&str, &str, Option<&Value>)> {
    for key in ["rawInput", "args"] {
        let Some(obj) = call[key].as_object() else { continue };
        let server = obj
            .get("ServerName")
            .or_else(|| obj.get("serverName"))
            .or_else(|| obj.get("server_name"))
            .and_then(Value::as_str);
        let tool = obj
            .get("ToolName")
            .or_else(|| obj.get("toolName"))
            .or_else(|| obj.get("tool_name"))
            .and_then(Value::as_str);
        if let (Some(server), Some(tool)) = (server, tool) {
            let args = obj.get("Arguments").or_else(|| obj.get("arguments"));
            return Some((server, tool, args));
        }
    }
    None
}

fn cairn_kind(tool: &str) -> &'static str {
    if CAIRN_READ_TOOLS.contains(&tool) {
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
    if let Some((_, _, Some(args))) = mcp_wrapper(call) {
        if !args.is_null() {
            card.input = Some(args.clone());
        }
    } else if !call["rawInput"].is_null() {
        card.input = Some(call["rawInput"].clone());
    } else if !call["args"].is_null() {
        card.input = Some(call["args"].clone());
    }
    let output = content_text(&call["content"]);
    if !output.is_empty() {
        card.output = clip(&output);
    } else if !call["rawOutput"].is_null() {
        card.output = clip(&raw_text(&call["rawOutput"]));
    }
    let names = names_of(call);
    card.cairn_tool = names.iter().find_map(|name| cairn_tool_name(name)).map(str::to_string).or(card.cairn_tool.take());
    if let Some(cairn) = card.cairn_tool.as_deref() {
        card.kind = cairn_kind(cairn).into();
    }
    if card.title.is_empty() {
        card.title = "Agent tool".into();
    }
    if card.kind.is_empty() {
        card.kind = "other".into();
    }
}

pub fn names_of(call: &Value) -> Vec<String> {
    let mut names: Vec<String> = ["title", "toolCallId"].iter().filter_map(|key| call[key].as_str().map(str::to_string)).collect();
    if let Some((server, tool, _)) = mcp_wrapper(call) {
        names.push(format!("{server}/{tool}"));
    }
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

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn unwraps_agy_call_mcp_tool_server_name_and_arguments() {
        let call = json!({
            "toolCallId": "call_1",
            "title": "MCP Tool create_page",
            "kind": "execute",
            "status": "pending",
            "rawInput": {
                "ServerName": "cairn",
                "ToolName": "create_page",
                "Arguments": { "space_id": 1, "title": "Plan" }
            }
        });
        assert!(names_of(&call).contains(&"cairn/create_page".to_string()));
        let mut card = ToolCard { id: "call_1".into(), ..ToolCard::default() };
        merge(&mut card, &call);
        assert_eq!(card.cairn_tool.as_deref(), Some("create_page"));
        assert_eq!(card.kind, "edit");
        assert_eq!(card.input, Some(json!({ "space_id": 1, "title": "Plan" })));
    }

    #[test]
    fn normalizes_read_delete_and_move_kinds_for_cairn_tools() {
        for (tool, expected_kind) in [("list_spaces", "read"), ("trash_node", "delete"), ("move_node", "move")] {
            let call = json!({
                "toolCallId": "c",
                "title": format!("MCP Tool {tool}"),
                "kind": "execute",
                "rawInput": { "ServerName": "cairn", "ToolName": tool, "Arguments": {} }
            });
            let mut card = ToolCard { id: "c".into(), ..ToolCard::default() };
            merge(&mut card, &call);
            assert_eq!(card.kind, expected_kind);
        }
    }
}
