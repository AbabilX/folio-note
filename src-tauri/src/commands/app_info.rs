use tauri::{AppHandle, Manager};

#[tauri::command]
pub fn data_dir(app: AppHandle) -> Result<String, String> {
    let dir = app.path().app_data_dir().map_err(|error| error.to_string())?;
    Ok(dir.to_string_lossy().into_owned())
}
