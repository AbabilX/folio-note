use super::shortcut_rules::to_accelerator;
use super::window::hide_capture;
use super::{CaptureState, CaptureView, IS_MAC, register};
use super::settings::save_settings;
use crate::commands::{Db, lock};
use tauri::{AppHandle, State};

#[tauri::command]
pub fn get_quick_capture(state: State<CaptureState>) -> Result<CaptureView, String> {
    let current = state.current.lock().map_err(|_| "quick capture is busy, try again".to_string())?;
    Ok(CaptureState::view(&current))
}

#[tauri::command]
pub fn set_quick_capture(app: AppHandle, state: State<CaptureState>, enabled: bool, shortcut: String) -> Result<CaptureView, String> {
    to_accelerator(&shortcut, IS_MAC)?;
    {
        let mut current = state.current.lock().map_err(|_| "quick capture is busy, try again".to_string())?;
        current.settings.enabled = enabled;
        current.settings.shortcut = shortcut;
        save_settings(&state.file, &current.settings)?;
    }
    Ok(register::apply(&app, &state))
}

#[tauri::command]
pub fn capture_to_inbox(db: State<Db>, text: String) -> Result<(), String> {
    lock(&db)?.append_to_inbox(&text).map(|_| ())
}

#[tauri::command]
pub fn hide_quick_capture(app: AppHandle) {
    hide_capture(&app);
}
