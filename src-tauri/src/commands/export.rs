use super::export_name::{export_kind, safe_file_name};
use super::{Db, FilesDir};
use super::headers::{header_text, percent_decode};
use folio_backup::export_page_bundle as write_page_bundle;
use tauri::{State, WebviewWindow};
use tauri::ipc::{InvokeBody, Request};
use tauri_plugin_dialog::DialogExt;

#[tauri::command]
pub async fn export_save(window: WebviewWindow, request: Request<'_>) -> Result<bool, String> {
    let InvokeBody::Raw(bytes) = request.body() else {
        return Err("expected the raw file bytes".to_string());
    };
    let file_name = safe_file_name(&percent_decode(&header_text(&request, "x-file-name")));
    let kind = export_kind(&file_name).ok_or("this file type can't be exported")?;
    let picked = window
        .dialog()
        .file()
        .set_parent(&window)
        .set_file_name(&file_name)
        .add_filter(kind.label, &[kind.extension])
        .blocking_save_file();
    let Some(picked) = picked else {
        return Ok(false);
    };
    let path = picked.into_path().map_err(|error| error.to_string())?;
    std::fs::write(&path, bytes).map_err(|error| format!("could not save the file: {error}"))?;
    Ok(true)
}

#[tauri::command]
pub async fn export_page_bundle(window: WebviewWindow, db: State<'_, Db>, files_dir: State<'_, FilesDir>, title: String, markdown: String) -> Result<bool, String> {
    let file_name = safe_file_name(&format!("{title}.zip"));
    let picked = window.dialog().file().set_parent(&window).set_file_name(&file_name).add_filter("Zip", &["zip"]).blocking_save_file();
    let Some(picked) = picked else {
        return Ok(false);
    };
    let path = picked.into_path().map_err(|error| error.to_string())?;
    write_page_bundle(&db.0, &files_dir.0, &title, &markdown, &path)?;
    Ok(true)
}
