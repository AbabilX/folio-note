use crate::stream::ToolCall;
use folio_agent_protocol::{FOLIO_READ_TOOLS, ToolCard, ToolStatus};
use serde_json::{Value, json};

pub const MAX_TOOL_OUTPUT_CHARS: usize = 20_000;

#[derive(Clone, Debug, PartialEq)]
pub struct McpTool {
    pub name: String,
    pub description: String,
    pub schema: Value,
    pub read_only: bool,
}

pub fn function_tools(tools: &[McpTool]) -> Vec<Value> {
    tools
        .iter()
        .map(|tool| json!({ "type": "function", "function": { "name": tool.name, "description": tool.description, "parameters": tool.schema } }))
        .collect()
}

pub fn kind_of(tool: &McpTool) -> &'static str {
    if tool.read_only || FOLIO_READ_TOOLS.contains(&tool.name.as_str()) {
        return "read";
    }
    match tool.name.as_str() {
        "trash_node" => "delete",
        "move_node" => "move",
        _ => "edit",
    }
}

pub fn shorten(text: &str) -> String {
    if text.chars().count() <= MAX_TOOL_OUTPUT_CHARS {
        return text.to_string();
    }
    let mut short: String = text.chars().take(MAX_TOOL_OUTPUT_CHARS).collect();
    short.push('…');
    short
}

pub fn tool_card(call: &ToolCall, kind: &str, input: Option<Value>, status: ToolStatus) -> ToolCard {
    ToolCard {
        id: call.id.clone(),
        title: call.name.replace('_', " "),
        kind: kind.to_string(),
        status,
        input,
        output: String::new(),
        folio_tool: Some(call.name.clone()),
    }
}
