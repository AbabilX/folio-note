use super::events::{AgentEvent, cairn_tool_name, pretty_json};
use serde_json::Value;

pub fn parse_claude_line(line: &str) -> Vec<AgentEvent> {
    let Ok(value) = serde_json::from_str::<Value>(line) else {
        return Vec::new();
    };
    match value["type"].as_str() {
        Some("system") if value["subtype"] == "init" => started(&value),
        Some("assistant") => assistant_parts(&value),
        Some("user") => tool_results(&value),
        Some("result") if value["is_error"] == true => vec![AgentEvent::Error {
            message: text_or(&value["result"], "The agent stopped with an error."),
        }],
        _ => Vec::new(),
    }
}

fn started(value: &Value) -> Vec<AgentEvent> {
    let session_id = value["session_id"].as_str().unwrap_or_default().to_string();
    vec![AgentEvent::Started { session_id }]
}

fn assistant_parts(value: &Value) -> Vec<AgentEvent> {
    content(value).iter().filter_map(assistant_part).collect()
}

fn assistant_part(part: &Value) -> Option<AgentEvent> {
    match part["type"].as_str()? {
        "text" => {
            let text = part["text"].as_str()?.to_string();
            (!text.trim().is_empty()).then_some(AgentEvent::Text { text, delta: false })
        }
        "tool_use" => Some(AgentEvent::ToolUse {
            id: part["id"].as_str()?.to_string(),
            name: cairn_tool_name(part["name"].as_str()?)?,
            input: pretty_json(&part["input"]),
        }),
        _ => None,
    }
}

fn tool_results(value: &Value) -> Vec<AgentEvent> {
    content(value)
        .iter()
        .filter(|part| part["type"] == "tool_result")
        .filter_map(|part| {
            Some(AgentEvent::ToolResult {
                id: part["tool_use_id"].as_str()?.to_string(),
                text: result_text(&part["content"]),
                is_error: part["is_error"] == true,
            })
        })
        .collect()
}

fn content(value: &Value) -> Vec<Value> {
    value["message"]["content"].as_array().cloned().unwrap_or_default()
}

fn result_text(content: &Value) -> String {
    if let Some(text) = content.as_str() {
        return text.to_string();
    }
    let parts = content.as_array().cloned().unwrap_or_default();
    let texts: Vec<&str> = parts.iter().filter_map(|part| part["text"].as_str()).collect();
    texts.join("\n")
}

fn text_or(value: &Value, fallback: &str) -> String {
    value.as_str().filter(|text| !text.is_empty()).unwrap_or(fallback).to_string()
}

#[cfg(test)]
mod tests {
    use super::parse_claude_line;
    use crate::agent_runner::events::AgentEvent;

    fn fixture_events() -> Vec<AgentEvent> {
        include_str!("fixtures/claude.jsonl").lines().flat_map(parse_claude_line).collect()
    }

    #[test]
    fn real_run_becomes_start_tools_results_and_text() {
        let events = fixture_events();
        assert_eq!(events[0], AgentEvent::Started { session_id: "11111111-2222-3333-4444-555555555555".into() });
        let names: Vec<&str> = events
            .iter()
            .filter_map(|event| match event {
                AgentEvent::ToolUse { name, .. } => Some(name.as_str()),
                _ => None,
            })
            .collect();
        assert_eq!(names, ["list_spaces", "create_page"]);
        assert!(events.iter().any(|event| matches!(event, AgentEvent::ToolResult { text, .. } if text == "1  🏠 Home")));
        assert!(matches!(events.last(), Some(AgentEvent::Text { text, delta: false }) if text.starts_with("Created")));
    }

    #[test]
    fn tool_input_is_kept_as_readable_json() {
        let events = fixture_events();
        let input = events.iter().find_map(|event| match event {
            AgentEvent::ToolUse { name, input, .. } if name == "create_page" => Some(input.clone()),
            _ => None,
        });
        assert!(input.unwrap().contains("\"title\": \"Agent panel test\""));
    }

    #[test]
    fn non_cairn_tools_and_noise_are_ignored() {
        assert!(parse_claude_line(r#"{"type":"rate_limit_event"}"#).is_empty());
        assert!(parse_claude_line("not json").is_empty());
        let other = r#"{"type":"assistant","message":{"content":[{"type":"tool_use","id":"t","name":"Bash","input":{}}]}}"#;
        assert!(parse_claude_line(other).is_empty());
    }

    #[test]
    fn error_result_becomes_an_error() {
        let line = r#"{"type":"result","is_error":true,"result":"Credit balance is too low"}"#;
        assert_eq!(parse_claude_line(line), vec![AgentEvent::Error { message: "Credit balance is too low".into() }]);
    }

    #[test]
    fn failed_tool_result_is_marked() {
        let line = r#"{"type":"user","message":{"content":[{"type":"tool_result","tool_use_id":"x","is_error":true,"content":"This page is locked in Cairn"}]}}"#;
        assert_eq!(
            parse_claude_line(line),
            vec![AgentEvent::ToolResult { id: "x".into(), text: "This page is locked in Cairn".into(), is_error: true }]
        );
    }
}
