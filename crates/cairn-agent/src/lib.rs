mod catalog;
mod claude;
mod detect;
mod launch;
mod mcp;
mod secrets;
mod status;
mod system_prompt;
mod version;

pub use catalog::{AgentSpec, CATALOG, InstallHint, Transport, find_spec};
pub use claude::{ClaudeAgent, helper_path};
pub use detect::{child_path_env, current_search_dirs, find_in, find_program, search_dirs};
pub use launch::{SessionRequest, acp_config, start_session};
pub use mcp::cairn_mcp_server;
pub use secrets::{clear_secret, is_secret_name, is_secret_set, private_dir, save_secret, secret_env, write_private_file};
pub use status::{AgentStatus, SecretStatus, list_agents, status_of};
pub use system_prompt::CAIRN_SYSTEM_PROMPT;
pub use version::first_version_line;
