use std::sync::atomic::{AtomicU64, Ordering};
use tauri::utils::config::BackgroundThrottlingPolicy;
use tauri::{AppHandle, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

/// Each window gets its own label: the one before may still be closing.
const LABEL_PREFIX: &str = "pdf-maker-";
static OPENED: AtomicU64 = AtomicU64::new(0);

pub fn is_pdf_window(label: &str) -> bool {
    label.starts_with(LABEL_PREFIX)
}

/// Never shown. Without the throttling rule macOS would stop its page.
pub fn open_hidden(app: &AppHandle) -> Result<WebviewWindow, String> {
    let label = format!("{LABEL_PREFIX}{}", OPENED.fetch_add(1, Ordering::SeqCst));
    WebviewWindowBuilder::new(app, label, WebviewUrl::App("index.html?pdf=1".into()))
        .title("PDF")
        .inner_size(800.0, 1000.0)
        .visible(false)
        .focused(false)
        .skip_taskbar(true)
        .background_throttling(BackgroundThrottlingPolicy::Disabled)
        .build()
        .map_err(|_| "the page could not be opened for printing".to_string())
}
