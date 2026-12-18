use super::events::{AgentEvent, cairn_tool_name, pretty_json};
use serde_json::Value;

pub fn parse_gemini_line(line: &str) -> Vec<AgentEvent> {
    let Ok(value) = serde_json::from_str::<Value>(line) else {
        return Vec::new();
    };
    let event = match value["type"].as_str() {
        Some("init") => Some(AgentEvent::Started {
            session_id: value["session_id"].as_str().unwrap_or_default().to_string(),
        }),
        Some("message") if value["role"] == "assistant" => assistant_text(&value),
        Some("tool_use") => tool_use(&value),
        Some("tool_result") => tool_result(&value),
        Some("error") if value["severity"] == "error" => error(&value["message"]),
        Some("result") if value["status"] == "error" => error(&value["error"]["message"]),
        _ => None,
    };
    event.into_iter().collect()
}

fn assistant_text(value: &Value) -> Option<AgentEvent> {
    let text = value["content"].as_str()?.to_string();
    let delta = value["delta"] == true;
    (!text.is_empty()).then_some(AgentEvent::Text { text, delta })
}

fn tool_use(value: &Value) -> Option<AgentEvent> {
    Some(AgentEvent::ToolUse {
        id: value["tool_id"].as_str()?.to_string(),
        name: cairn_tool_name(value["tool_name"].as_str()?)?,
        input: pretty_json(&value["parameters"]),
    })
}

fn tool_result(value: &Value) -> Option<AgentEvent> {
    let is_error = value["status"] == "error";
    let text = if is_error { &value["error"]["message"] } else { &value["output"] };
    Some(AgentEvent::ToolResult {
        id: value["tool_id"].as_str()?.to_string(),
        text: text.as_str().unwrap_or_default().to_string(),
        is_error,
    })
}

fn error(message: &Value) -> Option<AgentEvent> {
    let message = message.as_str().filter(|text| !text.is_empty()).unwrap_or("The agent stopped with an error.");
    Some(AgentEvent::Error { message: message.to_string() })
}

#[cfg(test)]
mod tests {
    use super::parse_gemini_line;
    use crate::agent_runner::events::AgentEvent;

    fn events(fixture: &str) -> Vec<AgentEvent> {
        fixture.lines().flat_map(parse_gemini_line).collect()
    }

    #[test]
    fn stream_becomes_start_tools_and_text_deltas() {
        let events = events(include_str!("fixtures/gemini.jsonl"));
        assert_eq!(events[0], AgentEvent::Started { session_id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee".into() });
        assert!(matches!(&events[1], AgentEvent::ToolUse { name, input, .. } if name == "search" && input.contains("Agent")));
        assert!(matches!(&events[2], AgentEvent::ToolResult { is_error: false, .. }));
        assert!(matches!(&events[4], AgentEvent::ToolResult { is_error: true, text, .. } if text.contains("Only Cairn")));
        assert_eq!(events[5], AgentEvent::Text { text: "Found **Agent panel test**.".into(), delta: true });
        assert_eq!(events.len(), 7);
    }

    #[test]
    fn warnings_and_user_echo_are_ignored() {
        assert!(parse_gemini_line(r#"{"type":"error","severity":"warning","message":"x"}"#).is_empty());
        assert!(parse_gemini_line(r#"{"type":"message","role":"user","content":"hi"}"#).is_empty());
    }

    #[test]
    fn errors_and_failed_results_become_errors() {
        let events = events(include_str!("fixtures/gemini-error.jsonl"));
        assert_eq!(events[1], AgentEvent::Error { message: "Quota exceeded".into() });
        assert_eq!(events[2], AgentEvent::Error { message: "Please sign in to Gemini".into() });
    }
}
