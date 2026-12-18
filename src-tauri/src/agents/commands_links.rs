use super::mcp_path;
use super::paths::data_dir;
use folio_agent::{AgentLink, LinkContext, agent_links, connect_agent, disconnect_agent};
use tauri::AppHandle;

fn link_context(app: &AppHandle) -> Result<LinkContext, String> {
    LinkContext::for_this_computer(mcp_path::resolve()?, data_dir(app)?.join("agent-links.json"))
}

#[tauri::command(async)]
pub fn list_agent_links(app: AppHandle) -> Result<Vec<AgentLink>, String> {
    Ok(agent_links(&link_context(&app)?))
}

#[tauri::command(async)]
pub fn connect_agent_link(app: AppHandle, id: String) -> Result<AgentLink, String> {
    connect_agent(&link_context(&app)?, &id)
}

#[tauri::command(async)]
pub fn disconnect_agent_link(app: AppHandle, id: String) -> Result<AgentLink, String> {
    disconnect_agent(&link_context(&app)?, &id)
}
