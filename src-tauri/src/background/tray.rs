use super::window::{quit, show_main};
use crate::quick_capture::open_capture;
use tauri::{
    AppHandle, Emitter, Wry,
    menu::{Menu, MenuEvent, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
};

const OPEN_ID: &str = "tray-open";
const NEW_PAGE_ID: &str = "tray-new-page";
const CAPTURE_ID: &str = "tray-quick-capture";
const QUIT_ID: &str = "tray-quit";
const NEW_PAGE_EVENT: &str = "folio://new-page";

fn build_menu(app: &AppHandle) -> tauri::Result<Menu<Wry>> {
    Menu::with_items(
        app,
        &[
            &MenuItem::with_id(app, OPEN_ID, "Open Folio Note", true, None::<&str>)?,
            &MenuItem::with_id(app, NEW_PAGE_ID, "New page", true, None::<&str>)?,
            &MenuItem::with_id(app, CAPTURE_ID, "Quick capture", true, None::<&str>)?,
            &PredefinedMenuItem::separator(app)?,
            &MenuItem::with_id(app, QUIT_ID, "Quit Folio Note", true, None::<&str>)?,
        ],
    )
}

fn on_menu_event(app: &AppHandle, event: MenuEvent) {
    match event.id().as_ref() {
        OPEN_ID => show_main(app),
        NEW_PAGE_ID => {
            show_main(app);
            let _ = app.emit_to("main", NEW_PAGE_EVENT, ());
        }
        CAPTURE_ID => open_capture(app),
        QUIT_ID => quit(app),
        _ => {}
    }
}

fn on_tray_click(tray: &tauri::tray::TrayIcon, event: TrayIconEvent) {
    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
        if cfg!(not(target_os = "macos")) {
            show_main(tray.app_handle());
        }
    }
}

pub fn build_tray(app: &AppHandle) -> tauri::Result<()> {
    TrayIconBuilder::with_id("folio-note")
        .icon(tauri::include_image!("icons/128x128.png"))
        .icon_as_template(false)
        .tooltip("Folio Note")
        .menu(&build_menu(app)?)
        .show_menu_on_left_click(cfg!(target_os = "macos"))
        .on_menu_event(on_menu_event)
        .on_tray_icon_event(on_tray_click)
        .build(app)?;
    Ok(())
}
