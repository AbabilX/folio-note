use super::cli_args::RunRequest;
use super::detect::{current_search_dirs, find_in};
use super::events::AgentEvent;
use super::prepare::{RunPaths, prepare};
use super::run::{Runs, start, stop};
use super::threads::{self, AgentThread, ThreadSummary};
use std::path::PathBuf;
use tauri::ipc::Channel;
use tauri::{AppHandle, Manager, State};

fn data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    app.path().app_data_dir().map_err(|error| error.to_string())
}

fn threads_dir(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(data_dir(app)?.join("agent-threads"))
}

#[tauri::command]
pub fn run_agent(app: AppHandle, runs: State<'_, Runs>, request: RunRequest, events: Channel<AgentEvent>) -> Result<(), String> {
    let command = request.agent.command();
    let cli_path = find_in(&current_search_dirs(), command).ok_or_else(|| format!("{command} is not installed"))?;
    let mcp_path = super::mcp_path::resolve()?;
    let data_dir = data_dir(&app)?;
    let threads_dir = threads_dir(&app)?;
    let paths = RunPaths { threads_dir: &threads_dir, data_dir: &data_dir, mcp_path: &mcp_path, cli_path: &cli_path };
    let run = prepare(&request, &paths)?;
    start(&runs.0, &request.thread_id, run, move |event| {
        let _ = events.send(event);
    })
}

#[tauri::command]
pub fn stop_agent(runs: State<'_, Runs>, thread_id: String) {
    stop(&runs.0, &thread_id);
}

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
pub fn delete_agent_thread(app: AppHandle, runs: State<'_, Runs>, id: String) -> Result<(), String> {
    stop(&runs.0, &id);
    threads::delete(&threads_dir(&app)?, &id)
}
