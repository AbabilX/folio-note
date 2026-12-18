use super::paths::secrets_dir;
use cairn_agent::{AgentStatus, CATALOG, clear_secret, list_agents as statuses, save_secret};
use tauri::AppHandle;

fn known_secret(name: &str) -> Result<(), String> {
    let known = CATALOG.iter().any(|spec| spec.env_secrets.contains(&name));
    if known { Ok(()) } else { Err("No agent uses that key".into()) }
}

#[tauri::command(async)]
pub fn list_agents(app: AppHandle) -> Result<Vec<AgentStatus>, String> {
    Ok(statuses(&secrets_dir(&app)?))
}

#[tauri::command]
pub fn save_agent_secret(app: AppHandle, name: String, value: String) -> Result<(), String> {
    known_secret(&name)?;
    save_secret(&secrets_dir(&app)?, &name, &value)
}

#[tauri::command]
pub fn clear_agent_secret(app: AppHandle, name: String) -> Result<(), String> {
    known_secret(&name)?;
    clear_secret(&secrets_dir(&app)?, &name)
}
