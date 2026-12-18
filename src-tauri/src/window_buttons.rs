use tauri::WebviewWindow;

#[cfg(target_os = "macos")]
fn show_buttons(window: &WebviewWindow, visible: bool) -> Result<(), String> {
    use objc2_app_kit::{NSWindow, NSWindowButton};
    let pointer = window.ns_window().map_err(|error| error.to_string())? as usize;
    window
        .run_on_main_thread(move || {
            let ns_window = unsafe { &*(pointer as *const NSWindow) };
            let kinds = [
                NSWindowButton::CloseButton,
                NSWindowButton::MiniaturizeButton,
                NSWindowButton::ZoomButton,
            ];
            for kind in kinds {
                if let Some(button) = ns_window.standardWindowButton(kind) {
                    button.setHidden(!visible);
                }
            }
        })
        .map_err(|error| error.to_string())
}

#[cfg(not(target_os = "macos"))]
fn show_buttons(_window: &WebviewWindow, _visible: bool) -> Result<(), String> {
    Ok(())
}

#[tauri::command]
pub fn set_window_buttons_visible(window: WebviewWindow, visible: bool) -> Result<(), String> {
    show_buttons(&window, visible)
}
