mod dock;
mod rules;
mod tray;
mod window;

use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{AppHandle, Manager, State};

pub use rules::HIDDEN_ARG;
pub use tray::build_tray;
#[cfg(not(target_os = "macos"))]
pub use window::show_main;
pub use window::{on_run_event, on_window_event, quit, start_hidden_if_asked};

pub struct BackgroundRun(AtomicBool);

impl Default for BackgroundRun {
    fn default() -> Self {
        Self(AtomicBool::new(true))
    }
}

impl BackgroundRun {
    fn is_on(&self) -> bool {
        self.0.load(Ordering::SeqCst)
    }
}

#[derive(Default)]
pub struct Quitting(AtomicBool);

impl Quitting {
    fn is_set(&self) -> bool {
        self.0.load(Ordering::SeqCst)
    }

    fn set(&self) {
        self.0.store(true, Ordering::SeqCst);
    }
}

#[tauri::command]
pub fn set_background_run(enabled: bool, state: State<BackgroundRun>) {
    state.0.store(enabled, Ordering::SeqCst);
}

pub fn manage_state(app: &AppHandle) {
    app.manage(BackgroundRun::default());
    app.manage(Quitting::default());
}
