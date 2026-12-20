use super::paths::data_dir;
use folio_agent::openrouter_key_file;
use folio_agent_openrouter::{Api, KeyCheck, KeyStatus, ModelInfo, OPENROUTER_API};
use std::time::Duration;
use tauri::AppHandle;

const CHECK_WAIT: Duration = Duration::from_secs(15);

fn saved_key(app: &AppHandle) -> Result<String, String> {
    let key = openrouter_key_file(&data_dir(app)?).load().api_key;
    if key.is_empty() { Err("Add your OpenRouter API key first.".into()) } else { Ok(key) }
}

#[tauri::command]
pub fn openrouter_status(app: AppHandle) -> Result<KeyStatus, String> {
    Ok(openrouter_key_file(&data_dir(&app)?).status())
}

#[tauri::command]
pub fn save_openrouter_key(app: AppHandle, key: String) -> Result<KeyStatus, String> {
    openrouter_key_file(&data_dir(&app)?).save_key(&key)
}

#[tauri::command]
pub fn clear_openrouter_key(app: AppHandle) -> Result<KeyStatus, String> {
    openrouter_key_file(&data_dir(&app)?).clear_key()
}

#[tauri::command]
pub fn set_openrouter_model(app: AppHandle, model: String) -> Result<KeyStatus, String> {
    openrouter_key_file(&data_dir(&app)?).save_model(&model)
}

#[tauri::command(async)]
pub fn test_openrouter_key(app: AppHandle, key: Option<String>) -> Result<KeyCheck, String> {
    let key = match key.map(|text| text.trim().to_string()).filter(|text| !text.is_empty()) {
        Some(typed) => {
            folio_agent_openrouter::check_key_text(&typed)?;
            typed
        }
        None => saved_key(&app)?,
    };
    Api::new(OPENROUTER_API, &key, CHECK_WAIT).check_key().map_err(|error| error.friendly())
}

#[tauri::command(async)]
pub fn list_openrouter_models(app: AppHandle) -> Result<Vec<ModelInfo>, String> {
    let key = openrouter_key_file(&data_dir(&app)?).load().api_key;
    Api::new(OPENROUTER_API, &key, CHECK_WAIT).models().map_err(|error| error.friendly())
}
