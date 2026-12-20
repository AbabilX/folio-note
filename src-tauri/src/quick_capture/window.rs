use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder, Window, WindowEvent};

pub const CAPTURE_WINDOW: &str = "capture";
const OPEN_EVENT: &str = "folio://capture-open";

fn show_or_build(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(CAPTURE_WINDOW) {
        let _ = window.center();
        let _ = window.show();
        let _ = window.set_focus();
        let _ = app.emit_to(CAPTURE_WINDOW, OPEN_EVENT, ());
        return;
    }
    let _ = WebviewWindowBuilder::new(app, CAPTURE_WINDOW, WebviewUrl::App("index.html?capture=1".into()))
        .title("Quick capture")
        .inner_size(520.0, 180.0)
        .resizable(false)
        .decorations(false)
        .always_on_top(true)
        .skip_taskbar(true)
        .center()
        .focused(true)
        .build();
}

pub fn open_capture(app: &AppHandle) {
    let app = app.clone();
    std::thread::spawn(move || show_or_build(&app));
}

pub fn hide_capture(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(CAPTURE_WINDOW) {
        let _ = window.hide();
    }
}

pub fn on_window_event(window: &Window, event: &WindowEvent) {
    if window.label() == CAPTURE_WINDOW && matches!(event, WindowEvent::Focused(false)) {
        let _ = window.hide();
    }
}
