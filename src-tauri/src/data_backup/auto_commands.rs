use super::paths::backup_paths;
use crate::commands::{Db, FilesDir};
use folio_backup::auto::{AutoSettings, load_settings, newest_backup_time, run_now_if_due, save_settings};
use serde::Serialize;
use std::path::Path;
use tauri::{AppHandle, State, WebviewWindow};
use tauri_plugin_dialog::DialogExt;

#[derive(Serialize)]
pub struct AutoBackupState {
    enabled: bool,
    folder: String,
    last_backup: Option<i64>,
}

fn state_of(settings: AutoSettings) -> AutoBackupState {
    let last_backup = (!settings.folder.is_empty()).then(|| newest_backup_time(Path::new(&settings.folder))).flatten();
    AutoBackupState { enabled: settings.enabled, folder: settings.folder, last_backup }
}

#[tauri::command]
pub fn get_auto_backup(app: AppHandle) -> Result<AutoBackupState, String> {
    Ok(state_of(load_settings(&backup_paths(&app)?.settings_file)))
}

#[tauri::command]
pub async fn choose_auto_backup_folder(app: AppHandle, window: WebviewWindow) -> Result<Option<AutoBackupState>, String> {
    let picked = window.dialog().file().set_parent(&window).blocking_pick_folder();
    let Some(picked) = picked else {
        return Ok(None);
    };
    let folder = picked.into_path().map_err(|error| error.to_string())?;
    let file = backup_paths(&app)?.settings_file;
    let settings = AutoSettings { folder: folder.to_string_lossy().into_owned(), ..load_settings(&file) };
    save_settings(&file, &settings)?;
    Ok(Some(state_of(settings)))
}

#[tauri::command]
pub async fn set_auto_backup_enabled(app: AppHandle, db: State<'_, Db>, files_dir: State<'_, FilesDir>, enabled: bool) -> Result<AutoBackupState, String> {
    let paths = backup_paths(&app)?;
    let mut settings = load_settings(&paths.settings_file);
    if enabled && !Path::new(&settings.folder).is_dir() {
        return Err("choose a backup folder first".to_string());
    }
    settings.enabled = enabled;
    save_settings(&paths.settings_file, &settings)?;
    if enabled {
        run_now_if_due(&db.0, &files_dir.0, &paths.work_dir, &settings)?;
    }
    Ok(state_of(settings))
}
