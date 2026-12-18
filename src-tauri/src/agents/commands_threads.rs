use super::paths::threads_dir;
use super::sessions::AgentSessions;
use super::threads::{self, AgentThread, ThreadSummary};
use tauri::{AppHandle, State};

#[tauri::command]
pub fn list_agent_threads(app: AppHandle) -> Result<Vec<ThreadSummary>, String> {
    Ok(threads::list(&threads_dir(&app)?))
}

#[tauri::command]
pub fn get_agent_thread(app: AppHandle, id: String) -> Result<AgentThread, String> {
    threads::load(&threads_dir(&app)?, &id)
}

#[tauri::command]
pub fn save_agent_thread(app: AppHandle, thread: AgentThread) -> Result<(), String> {
    threads::save(&threads_dir(&app)?, &thread)
}

#[tauri::command]
pub fn delete_agent_thread(app: AppHandle, sessions: State<'_, AgentSessions>, id: String) -> Result<(), String> {
    sessions.close(&id);
    threads::delete(&threads_dir(&app)?, &id)
}
