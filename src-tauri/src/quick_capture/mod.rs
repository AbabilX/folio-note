pub mod commands;
mod register;
mod settings;
mod shortcut_rules;
mod window;

use serde::Serialize;
use settings::{CaptureSettings, SETTINGS_FILE, load_settings};
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use tauri::{AppHandle, Manager};

pub use window::{on_window_event, open_capture};

pub const IS_MAC: bool = cfg!(target_os = "macos");

#[derive(Serialize, Clone)]
pub struct CaptureView {
    pub enabled: bool,
    pub shortcut: String,
    pub space_id: Option<i64>,
    pub page_name: String,
    pub error: Option<String>,
}

struct Current {
    settings: CaptureSettings,
    registered: Option<String>,
    error: Option<String>,
}

pub struct CaptureState {
    file: PathBuf,
    current: Mutex<Current>,
}

impl CaptureState {
    fn view(current: &Current) -> CaptureView {
        CaptureView {
            enabled: current.settings.enabled,
            shortcut: current.settings.shortcut.clone(),
            space_id: current.settings.space_id,
            page_name: current.settings.page_name.clone(),
            error: current.error.clone(),
        }
    }
}

pub fn setup(app: &AppHandle, data_dir: &Path) {
    let file = data_dir.join(SETTINGS_FILE);
    let settings = load_settings(&file, IS_MAC);
    app.manage(CaptureState { file, current: Mutex::new(Current { settings, registered: None, error: None }) });
    register::apply(app, &app.state::<CaptureState>());
}
