use super::export_name::{export_kind, safe_file_name};
use super::headers::{header_text, percent_decode};
use tauri::WebviewWindow;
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
