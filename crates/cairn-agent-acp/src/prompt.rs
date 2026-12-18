use cairn_agent_protocol::TurnStatus;
use serde_json::{Value, json};

pub fn content(text: &str, system_prompt: Option<&str>) -> Value {
    let mut blocks = Vec::new();
    if let Some(system) = system_prompt.filter(|system| !system.trim().is_empty()) {
        blocks.push(json!({ "type": "text", "text": format!("<cairn-instructions>\n{system}\n</cairn-instructions>") }));
    }
    blocks.push(json!({ "type": "text", "text": text }));
    Value::Array(blocks)
}

pub fn status_of(stop_reason: &str) -> TurnStatus {
    match stop_reason {
        "cancelled" => TurnStatus::Cancelled,
        "refusal" => TurnStatus::Refused,
        "max_tokens" | "max_turn_requests" => TurnStatus::MaxTokens,
        _ => TurnStatus::Completed,
    }
}

pub fn mcp_entries(servers: &[cairn_agent_protocol::McpServer]) -> Value {
    servers
        .iter()
        .map(|server| {
            json!({
                "name": server.name,
                "command": server.command,
                "args": server.args,
                "env": [],
            })
        })
        .collect()
}
