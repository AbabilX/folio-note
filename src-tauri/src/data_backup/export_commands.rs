use super::paths::backup_paths;
use crate::commands::{Db, FilesDir};
use folio_backup::{backup_file_name, create_backup, export_markdown, local_now_seconds};
use serde::Serialize;
use std::path::PathBuf;
use tauri::{AppHandle, State, WebviewWindow};
use tauri_plugin_dialog::DialogExt;

const EXPORT_PREFIX: &str = "folio-markdown-export";
const BACKUP_PREFIX: &str = "folio-backup";

#[derive(Serialize)]
pub struct ExportDone {
    path: String,
    pages: usize,
    files: usize,
    attachments: usize,
    skipped: usize,
}

fn ask_where_to_save(window: &WebviewWindow, file_name: String) -> Result<Option<PathBuf>, String> {
    let picked = window
        .dialog()
        .file()
        .set_parent(window)
        .set_file_name(file_name)
        .add_filter("Zip", &["zip"])
        .blocking_save_file();
    match picked {
        Some(path) => path.into_path().map(Some).map_err(|error| error.to_string()),
        None => Ok(None),
    }
}

#[tauri::command]
pub async fn export_all_markdown(window: WebviewWindow, db: State<'_, Db>, files_dir: State<'_, FilesDir>) -> Result<Option<ExportDone>, String> {
    let Some(path) = ask_where_to_save(&window, backup_file_name(EXPORT_PREFIX, local_now_seconds()))? else {
        return Ok(None);
    };
    let summary = export_markdown(&db.0, &files_dir.0, &path)?;
    Ok(Some(ExportDone { path: path.to_string_lossy().into_owned(), pages: summary.pages, files: summary.files, attachments: summary.attachments, skipped: summary.skipped }))
}

#[tauri::command]
pub async fn backup_now(app: AppHandle, window: WebviewWindow, db: State<'_, Db>, files_dir: State<'_, FilesDir>) -> Result<Option<String>, String> {
    let Some(path) = ask_where_to_save(&window, backup_file_name(BACKUP_PREFIX, local_now_seconds()))? else {
        return Ok(None);
    };
    create_backup(&db.0, &files_dir.0, &backup_paths(&app)?.work_dir, &path)?;
    Ok(Some(path.to_string_lossy().into_owned()))
}
