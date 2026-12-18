use crate::process::LaunchSpec;
use cairn_agent_protocol::{McpServer, NotesAccess};

#[derive(Clone, Debug, Default)]
pub struct AcpConfig {
    pub agent_id: String,
    pub name: String,
    pub launch: LaunchSpec,
    pub auth_method: Option<String>,
    pub setup_hint: String,
    pub mcp_servers: Vec<McpServer>,
    pub system_prompt: String,
    pub resume: Option<String>,
    pub notes_access: NotesAccess,
}
