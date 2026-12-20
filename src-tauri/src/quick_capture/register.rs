use super::shortcut_rules::to_accelerator;
use super::window::open_capture;
use super::{CaptureState, CaptureView, IS_MAC};
use tauri::AppHandle;
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

const TAKEN_MESSAGE: &str = "That shortcut is already used by another app or by your system. Choose a different one.";

fn press(app: &AppHandle, pressed: bool) {
    if pressed {
        open_capture(app);
    }
}

pub fn apply(app: &AppHandle, state: &CaptureState) -> CaptureView {
    let Ok(mut current) = state.current.lock() else {
        return CaptureView { enabled: false, shortcut: String::new(), space_id: None, page_name: String::new(), error: Some("quick capture is busy, try again".to_string()) };
    };
    if let Some(old) = current.registered.take() {
        let _ = app.global_shortcut().unregister(old.as_str());
    }
    current.error = None;
    if current.settings.enabled {
        match to_accelerator(&current.settings.shortcut, IS_MAC) {
            Ok(accelerator) => match app.global_shortcut().on_shortcut(accelerator.as_str(), |app, _, event| press(app, event.state() == ShortcutState::Pressed)) {
                Ok(()) => current.registered = Some(accelerator),
                Err(_) => current.error = Some(TAKEN_MESSAGE.to_string()),
            },
            Err(message) => current.error = Some(message),
        }
    }
    CaptureState::view(&current)
}
