use crate::commands::{Db, FilesDir};
use folio_import::{ImportSummary, ImportTarget, import_path};
use serde::Serialize;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, State, WebviewWindow};
use tauri_plugin_dialog::DialogExt;

const PROGRESS_EVENT: &str = "import-progress";

#[derive(Default)]
pub struct PendingImport(Mutex<Option<PathBuf>>);

#[derive(Serialize)]
pub struct PickedSource {
    name: String,
}

fn pick(window: &WebviewWindow, kind: &str) -> Option<PathBuf> {
    let dialog = window.dialog().file().set_parent(window);
    let picked = match kind {
        "folder" => dialog.blocking_pick_folder(),
        "zip" => dialog.add_filter("Zip", &["zip"]).blocking_pick_file(),
        _ => dialog.add_filter("Markdown", &["md", "markdown"]).blocking_pick_file(),
    };
    picked.and_then(|path| path.into_path().ok())
}

fn display_name(path: &std::path::Path) -> String {
    let stem = path.file_stem().or_else(|| path.file_name());
    stem.map(|name| name.to_string_lossy().into_owned()).unwrap_or_else(|| "Imported".to_string())
}

#[tauri::command]
pub async fn pick_import_source(window: WebviewWindow, pending: State<'_, PendingImport>, kind: String) -> Result<Option<PickedSource>, String> {
    let Some(path) = pick(&window, &kind) else {
        return Ok(None);
    };
    let name = display_name(&path);
    *pending.0.lock().map_err(|_| "try again".to_string())? = Some(path);
    Ok(Some(PickedSource { name }))
}

#[tauri::command]
pub async fn run_import(app: AppHandle, pending: State<'_, PendingImport>, space_id: Option<i64>, new_space_name: String) -> Result<ImportSummary, String> {
    let path = pending.0.lock().map_err(|_| "try again".to_string())?.take().ok_or("pick something to import first")?;
    let target = ImportTarget { space_id, new_space_name };
    let worker = app.clone();
    tauri::async_runtime::spawn_blocking(move || {
        let db = worker.state::<Db>();
        let files_dir = worker.state::<FilesDir>();
        let emitter = worker.clone();
        let mut report = move |progress| {
            let _ = emitter.emit(PROGRESS_EVENT, progress);
        };
        import_path(&db.0, &files_dir.0, &path, &target, &mut report)
    })
    .await
    .map_err(|_| "the import stopped unexpectedly".to_string())?
}
