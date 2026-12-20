use super::shortcut_rules::to_accelerator;
use super::window::hide_capture;
use super::{CaptureState, CaptureView, IS_MAC, register};
use super::settings::save_settings;
use crate::commands::{Db, lock};
use tauri::{AppHandle, State};

#[tauri::command]
pub fn get_quick_capture(state: State<CaptureState>) -> Result<CaptureView, String> {
    let current = state.current.lock().map_err(|_| "quick capture is busy, try again".to_string())?;
    Ok(CaptureState::view(&current))
}

#[tauri::command]
pub fn set_quick_capture(app: AppHandle, state: State<CaptureState>, enabled: bool, shortcut: String) -> Result<CaptureView, String> {
    to_accelerator(&shortcut, IS_MAC)?;
    {
        let mut current = state.current.lock().map_err(|_| "quick capture is busy, try again".to_string())?;
        current.settings.enabled = enabled;
        current.settings.shortcut = shortcut;
        save_settings(&state.file, &current.settings)?;
    }
    Ok(register::apply(&app, &state))
}

fn save_capture(db: &Db, text: &str) -> Result<(), String> {
    lock(db)?.append_to_inbox(text).map(|_| ())
}

#[tauri::command]
pub fn capture_to_inbox(db: State<Db>, text: String) -> Result<(), String> {
    save_capture(&db, &text)
}

#[tauri::command]
pub fn hide_quick_capture(app: AppHandle) {
    hide_capture(&app);
}

#[cfg(test)]
mod tests {
    use super::*;
    use folio_store::Store;
    use std::sync::Mutex;
    use std::sync::atomic::{AtomicUsize, Ordering};

    static NEXT_FILE: AtomicUsize = AtomicUsize::new(0);

    fn new_db() -> Db {
        let number = NEXT_FILE.fetch_add(1, Ordering::SeqCst);
        let dir = std::env::temp_dir().join(format!("folio-capture-test-{}-{number}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        Db(Mutex::new(Store::open(&dir.join("folio.db")).unwrap()))
    }

    fn inbox_text(db: &Db) -> String {
        let store = lock(db).unwrap();
        let space = store.list_spaces().unwrap().remove(0);
        let inbox = store.list_nodes(space.id).unwrap().into_iter().find(|node| node.title == "Inbox").unwrap();
        store.get_page(inbox.id).unwrap().content
    }

    #[test]
    fn a_saved_capture_creates_the_inbox_page() {
        let db = new_db();
        save_capture(&db, "buy milk").unwrap();
        assert!(inbox_text(&db).contains("buy milk"));
    }

    #[test]
    fn bangla_and_emoji_survive_the_trip() {
        let db = new_db();
        save_capture(&db, "আজকের কাজ 🌿").unwrap();
        assert!(inbox_text(&db).contains("আজকের কাজ 🌿"));
    }

    #[test]
    fn a_blank_capture_is_refused_and_makes_no_page() {
        let db = new_db();
        assert!(save_capture(&db, "  \n ").is_err());
        let store = lock(&db).unwrap();
        let space = store.list_spaces().unwrap().remove(0);
        assert!(store.list_nodes(space.id).unwrap().iter().all(|node| node.title != "Inbox"));
    }
}
