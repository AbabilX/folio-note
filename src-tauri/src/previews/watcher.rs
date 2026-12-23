use super::OpenPreviews;
use super::rules::{room_for_more, should_look};
use super::window::open_preview_window;
use folio_store::{Store, now_millis};
use std::path::PathBuf;
use std::time::Duration;
use tauri::{AppHandle, Manager};

const CHECK_EVERY: Duration = Duration::from_secs(1);

fn open_waiting(app: &AppHandle, store: &Store) {
    let Ok(waiting) = store.take_preview_requests(now_millis()) else { return };
    for preview in waiting {
        let title = preview.title.clone();
        let key = app.state::<OpenPreviews>().add(preview);
        open_preview_window(app, key, &title);
    }
}

/// One pass: returns true when previews are waiting but there is no room yet,
/// so the next pass looks again even if the database did not change.
fn check(app: &AppHandle, store: &Store) -> bool {
    if !store.has_preview_requests().unwrap_or(false) {
        return false;
    }
    if !room_for_more(app.state::<OpenPreviews>().count()) {
        return true;
    }
    open_waiting(app, store);
    false
}

/// Watches the shared database (its own connection, so the app's Db lock is
/// never held) and opens a window for every preview folio-mcp queued.
/// Runs once at start too, so previews queued while the app was closed show.
pub fn start_watcher(app: AppHandle, db_path: PathBuf) {
    std::thread::spawn(move || {
        let Ok(store) = Store::open(&db_path) else { return };
        let mut last_version = None;
        let mut waiting_for_room = false;
        loop {
            if let Ok(version) = store.data_version() {
                if should_look(last_version, version) || waiting_for_room {
                    last_version = Some(version);
                    waiting_for_room = check(&app, &store);
                }
            }
            std::thread::sleep(CHECK_EVERY);
        }
    });
}
