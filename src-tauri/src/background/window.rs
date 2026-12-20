use super::dock::apply_dock;
use super::rules::{dock_policy, launched_hidden, should_hide_on_close};
use super::{BackgroundRun, Quitting};
use crate::commands::{Db, lock};
use folio_store::now_millis;
use tauri::{AppHandle, Emitter, Manager, RunEvent, Window, WindowEvent};

const MAIN_WINDOW: &str = "main";
const LOCK_NOW_EVENT: &str = "folio://lock-now";

pub fn show_main(app: &AppHandle) {
    apply_dock(app, dock_policy(true, true));
    if let Some(window) = app.get_webview_window(MAIN_WINDOW) {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

pub fn start_hidden_if_asked(app: &AppHandle) {
    let args: Vec<String> = std::env::args().collect();
    if launched_hidden(&args) {
        apply_dock(app, dock_policy(false, app.state::<BackgroundRun>().is_on()));
    } else {
        show_main(app);
    }
}

pub fn quit(app: &AppHandle) {
    app.state::<Quitting>().set();
    app.exit(0);
}

pub fn on_window_event(window: &Window, event: &WindowEvent) {
    let WindowEvent::CloseRequested { api, .. } = event else {
        return;
    };
    if window.label() != MAIN_WINDOW {
        return;
    }
    let app = window.app_handle();
    if !should_hide_on_close(app.state::<BackgroundRun>().is_on(), app.state::<Quitting>().is_set()) {
        return;
    }
    api.prevent_close();
    lock_if_enabled(app);
    let _ = window.hide();
    apply_dock(app, dock_policy(false, true));
}

pub fn on_run_event(app: &AppHandle, event: &RunEvent) {
    match event {
        RunEvent::ExitRequested { .. } => app.state::<Quitting>().set(),
        #[cfg(target_os = "macos")]
        RunEvent::Reopen { .. } => show_main(app),
        _ => {}
    }
}

fn lock_if_enabled(app: &AppHandle) {
    let db = app.state::<Db>();
    let enabled = lock(&db).and_then(|store| store.lock_status(now_millis())).map(|status| status.enabled);
    if enabled == Ok(true) {
        let _ = app.emit(LOCK_NOW_EVENT, ());
    }
}
