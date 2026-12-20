use std::path::PathBuf;
use tauri::{AppHandle, Manager};

const SETTINGS_FILE: &str = "backup-settings.json";
const WORK_FOLDER: &str = "backup-work";
const SAFETY_FOLDER: &str = "safety-backups";

pub struct BackupPaths {
    pub settings_file: PathBuf,
    pub work_dir: PathBuf,
    pub safety_dir: PathBuf,
}

pub fn backup_paths(app: &AppHandle) -> Result<BackupPaths, String> {
    let data = app.path().app_data_dir().map_err(|error| error.to_string())?;
    Ok(BackupPaths {
        settings_file: data.join(SETTINGS_FILE),
        work_dir: data.join(WORK_FOLDER),
        safety_dir: data.join(SAFETY_FOLDER),
    })
}
