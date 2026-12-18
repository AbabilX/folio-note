use super::system_prompt::CAIRN_SYSTEM_PROMPT;
use serde::Deserialize;
use std::path::Path;

pub const READ_TOOLS: [&str; 4] = ["list_spaces", "list_tree", "search", "read_page"];
pub const WRITE_TOOLS: [&str; 8] = [
    "create_page",
    "create_folder",
    "update_page",
    "append_to_page",
    "edit_page",
    "rename_node",
    "move_node",
    "attach_file",
];
const CLAUDE_BLOCKED: [&str; 6] = ["Bash", "Edit", "Write", "NotebookEdit", "WebFetch", "WebSearch"];
const EFFORTS: [&str; 3] = ["low", "medium", "high"];

#[derive(Debug, Clone, Copy, PartialEq, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum AgentKind {
    Claude,
    Gemini,
}

impl AgentKind {
    pub fn command(self) -> &'static str {
        match self {
            AgentKind::Claude => "claude",
            AgentKind::Gemini => "gemini",
        }
    }
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RunRequest {
    pub thread_id: String,
    pub agent: AgentKind,
    pub prompt: String,
    pub model: String,
    pub effort: String,
    pub allow_writes: bool,
    pub session_id: String,
}

pub fn allowed_tools(allow_writes: bool) -> Vec<&'static str> {
    let mut tools = READ_TOOLS.to_vec();
    if allow_writes {
        tools.extend(WRITE_TOOLS);
    }
    tools
}

pub fn claude_args(request: &RunRequest, mcp_config: &Path) -> Vec<String> {
    let mut args: Vec<String> = vec!["-p".into()];
    args.extend(["--output-format", "stream-json", "--verbose", "--strict-mcp-config", "--tools", ""].map(String::from));
    args.extend(["--mcp-config".into(), mcp_config.to_string_lossy().into_owned()]);
    args.push("--allowedTools".into());
    args.extend(allowed_tools(request.allow_writes).iter().map(|tool| format!("mcp__cairn__{tool}")));
    args.push("--disallowedTools".into());
    args.extend(CLAUDE_BLOCKED.map(String::from));
    if !request.allow_writes {
        args.extend(WRITE_TOOLS.iter().map(|tool| format!("mcp__cairn__{tool}")));
    }
    args.extend(["--append-system-prompt".into(), CAIRN_SYSTEM_PROMPT.into()]);
    push_model(&mut args, "--model", &request.model);
    if EFFORTS.contains(&request.effort.as_str()) {
        args.extend(["--effort".into(), request.effort.clone()]);
    }
    push_session(&mut args, &request.session_id);
    args.extend(["--".into(), request.prompt.clone()]);
    args
}

pub fn gemini_args(request: &RunRequest, policy: &Path) -> Vec<String> {
    let mut args: Vec<String> = vec![format!("--prompt={}", request.prompt)];
    args.extend(["--output-format", "stream-json", "--allowed-mcp-server-names", "cairn", "--skip-trust"].map(String::from));
    args.extend(["--approval-mode".into(), "default".into()]);
    args.extend(["--admin-policy".into(), policy.to_string_lossy().into_owned()]);
    push_model(&mut args, "--model", &request.model);
    push_session(&mut args, &request.session_id);
    args
}

fn push_model(args: &mut Vec<String>, flag: &str, model: &str) {
    if is_safe_word(model) && model != "default" {
        args.extend([flag.to_string(), model.to_string()]);
    }
}

fn push_session(args: &mut Vec<String>, session_id: &str) {
    if is_safe_word(session_id) {
        args.extend(["--resume".to_string(), session_id.to_string()]);
    }
}

pub fn is_safe_word(value: &str) -> bool {
    !value.is_empty()
        && value.len() <= 80
        && !value.starts_with('-')
        && value.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '.' | '_'))
}

#[cfg(test)]
#[path = "cli_args_tests.rs"]
mod tests;
