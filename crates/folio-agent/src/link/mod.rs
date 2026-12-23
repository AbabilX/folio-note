mod desktop_config;
mod desktop_link;
mod link_ops;
mod link_record;
mod link_status;
mod rules_block;
mod run_cli;
mod safe_write;
mod targets;

pub use desktop_config::desktop_config_file;
pub use link_ops::{connect_agent, disconnect_agent};
pub use link_status::{AgentLink, LinkContext, agent_links};
pub use rules_block::{has_folio_block, with_folio_block, without_folio_block};
pub use run_cli::run_cli;
pub use targets::{LINK_TARGETS, LinkKind, LinkTarget, SERVER_NAME, find_link_target, shown_command};
