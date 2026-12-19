use tauri::WebviewWindow;

/// Matches `app.windows[0].trafficLightPosition` in `tauri.conf.json`, centering the
/// macOS traffic lights vertically inside the 42px `.sb-drag` top bar (`21px` center).
#[cfg(target_os = "macos")]
const TRAFFIC_LIGHT_X: f64 = 14.0;
#[cfg(target_os = "macos")]
const TRAFFIC_LIGHT_Y: f64 = 23.0;

#[cfg(target_os = "macos")]
fn position_traffic_lights(ns_window: &objc2_app_kit::NSWindow) {
    use objc2_app_kit::{NSWindowButton, NSWindowStyleMask};

    if ns_window.styleMask().contains(NSWindowStyleMask::FullScreen) {
        return;
    }

    let Some(close) = ns_window.standardWindowButton(NSWindowButton::CloseButton) else {
        return;
    };
    let Some(miniaturize) = ns_window.standardWindowButton(NSWindowButton::MiniaturizeButton) else {
        return;
    };
    let Some(zoom) = ns_window.standardWindowButton(NSWindowButton::ZoomButton) else {
        return;
    };
    // SAFETY: Running on the main thread inside `run_on_main_thread`, where AppKit
    // view-hierarchy access is valid and `close` is retained for this call.
    let Some(title_bar_container) = (unsafe { close.superview().and_then(|view| view.superview()) }) else {
        return;
    };

    let close_rect = close.frame();
    let title_bar_height = close_rect.size.height + TRAFFIC_LIGHT_Y;
    let mut title_bar_rect = title_bar_container.frame();
    title_bar_rect.size.height = title_bar_height;
    title_bar_rect.origin.y = ns_window.frame().size.height - title_bar_height;
    title_bar_container.setFrame(title_bar_rect);

    let space_between = miniaturize.frame().origin.x - close_rect.origin.x;
    for (index, button) in [close, miniaturize, zoom].into_iter().enumerate() {
        let mut origin = button.frame().origin;
        origin.x = TRAFFIC_LIGHT_X + (index as f64 * space_between);
        button.setFrameOrigin(origin);
    }
}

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
                if let Some(button) = ns_window.standardWindowButton(kind)
                    && button.isHidden() == visible
                {
                    button.setHidden(!visible);
                }
            }
            // AppKit resets titlebar container layout whenever standard window buttons
            // toggle visibility, so re-apply the configured traffic-light inset.
            if visible {
                position_traffic_lights(ns_window);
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
