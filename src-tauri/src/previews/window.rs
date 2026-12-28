use super::rules::preview_label;
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};

pub fn open_preview_window(app: &AppHandle, key: u64, title: &str) {
    let label = preview_label(key);
    let url = WebviewUrl::App(format!("index.html?preview={key}").into());
    let built = WebviewWindowBuilder::new(app, &label, url)
        .title(title)
        .inner_size(780.0, 680.0)
        .min_inner_size(420.0, 320.0)
        .always_on_top(true)
        .focused(true)
        .center()
        .prevent_overflow()
        .disable_drag_drop_handler()
        .build();
    if let Ok(window) = built {
        let _ = window.set_focus();
    } else if let Some(open) = app.try_state::<super::OpenPreviews>() {
        open.remove(key);
    }
}
