use std::path::PathBuf;
use tauri::{AppHandle, Manager};

pub fn data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    app.path().app_data_dir().map_err(|error| error.to_string())
}

pub fn threads_dir(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(data_dir(app)?.join("agent-threads"))
}

pub fn secrets_dir(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(data_dir(app)?.join("agent-secrets"))
}
