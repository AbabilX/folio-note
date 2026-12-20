use super::paths::backup_paths;
use crate::commands::{Db, FilesDir};
use folio_backup::{inspect_backup, restore_backup};
use serde::Serialize;
use std::path::PathBuf;
use tauri::{AppHandle, State, WebviewWindow};
use tauri_plugin_dialog::DialogExt;

#[derive(Serialize)]
pub struct RestorePreview {
    path: String,
    files: usize,
    bytes: u64,
}

#[tauri::command]
pub async fn pick_backup_to_restore(window: WebviewWindow) -> Result<Option<RestorePreview>, String> {
    let picked = window.dialog().file().set_parent(&window).add_filter("Folio Note backup", &["zip"]).blocking_pick_file();
    let Some(picked) = picked else {
        return Ok(None);
    };
    let path = picked.into_path().map_err(|error| error.to_string())?;
    let summary = inspect_backup(&path)?;
    Ok(Some(RestorePreview { path: path.to_string_lossy().into_owned(), files: summary.files, bytes: summary.bytes }))
}

#[tauri::command]
pub async fn restore_from_backup(app: AppHandle, db: State<'_, Db>, files_dir: State<'_, FilesDir>, path: String) -> Result<(), String> {
    let paths = backup_paths(&app)?;
    restore_backup(&db.0, &files_dir.0, &paths.work_dir, &paths.safety_dir, &PathBuf::from(path))
}

#[tauri::command]
pub fn restart_app(app: AppHandle) {
    app.request_restart();
}
