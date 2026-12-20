use crate::access_mode::AccessMode;
use crate::attachment::Attachment;
use serde::{Deserialize, Serialize};
use std::path::PathBuf;

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct McpServer {
    pub name: String,
    pub command: PathBuf,
    pub args: Vec<String>,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct HelperStart {
    pub cwd: PathBuf,
    pub claude_path: PathBuf,
    #[serde(default)]
    pub resume: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub fork_at: Option<String>,
    pub mcp_servers: Vec<McpServer>,
    pub system_prompt: String,
    #[serde(default)]
    pub access_mode: AccessMode,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum HelperCommand {
    Start(HelperStart),
    Prompt {
        text: String,
        #[serde(default, skip_serializing_if = "Vec::is_empty")]
        attachments: Vec<Attachment>,
    },
    Cancel,
    SetOption { option_id: String, value: String },
    AnswerPermission { request_id: String, option_id: String },
    SetAccessMode { mode: AccessMode },
    ResetAllowed,
    Shutdown,
}
