use serde::Serialize;

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum AgentEvent {
    Started { session_id: String },
    Text { text: String, delta: bool },
    ToolUse { id: String, name: String, input: String },
    ToolResult { id: String, text: String, is_error: bool },
    Error { message: String },
    Done { seconds: u64, steps: u32, session_id: String, stopped: bool },
}

pub fn cairn_tool_name(name: &str) -> Option<String> {
    let short = name
        .strip_prefix("mcp__cairn__")
        .or_else(|| name.strip_prefix("mcp_cairn_"))
        .unwrap_or(name);
    let known = super::cli_args::READ_TOOLS.iter().chain(super::cli_args::WRITE_TOOLS.iter());
    known.into_iter().find(|tool| **tool == short).map(|tool| tool.to_string())
}

pub fn pretty_json(value: &serde_json::Value) -> String {
    serde_json::to_string_pretty(value).unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::cairn_tool_name;

    #[test]
    fn both_prefixes_and_bare_names_are_cairn_tools() {
        assert_eq!(cairn_tool_name("mcp__cairn__read_page").as_deref(), Some("read_page"));
        assert_eq!(cairn_tool_name("mcp_cairn_search").as_deref(), Some("search"));
        assert_eq!(cairn_tool_name("edit_page").as_deref(), Some("edit_page"));
    }

    #[test]
    fn other_tools_are_not_cairn_tools() {
        assert_eq!(cairn_tool_name("ToolSearch"), None);
        assert_eq!(cairn_tool_name("run_shell_command"), None);
        assert_eq!(cairn_tool_name("mcp__other__read_page"), None);
    }
}
