use super::shortcut_rules::to_accelerator;
use super::window::hide_capture;
use super::{CaptureState, CaptureView, IS_MAC, register};
use super::settings::{CaptureSettings, clean_page_name, save_settings};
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

#[tauri::command]
pub fn set_capture_target(state: State<CaptureState>, space_id: Option<i64>, page_name: String) -> Result<CaptureView, String> {
    let mut current = state.current.lock().map_err(|_| "quick capture is busy, try again".to_string())?;
    current.settings.space_id = space_id;
    current.settings.page_name = clean_page_name(&page_name);
    save_settings(&state.file, &current.settings)?;
    Ok(CaptureState::view(&current))
}

fn save_capture(db: &Db, target: &CaptureSettings, text: &str) -> Result<(), String> {
    lock(db)?.append_to_capture_target(target.space_id, &target.page_name, text).map(|_| ())
}

#[tauri::command]
pub fn capture_to_inbox(db: State<Db>, state: State<CaptureState>, text: String) -> Result<(), String> {
    let target = state.current.lock().map_err(|_| "quick capture is busy, try again".to_string())?.settings.clone();
    save_capture(&db, &target, &text)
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
        save_capture(&db, &CaptureSettings::default(), "buy milk").unwrap();
        assert!(inbox_text(&db).contains("buy milk"));
    }

    #[test]
    fn bangla_and_emoji_survive_the_trip() {
        let db = new_db();
        save_capture(&db, &CaptureSettings::default(), "আজকের কাজ 🌿").unwrap();
        assert!(inbox_text(&db).contains("আজকের কাজ 🌿"));
    }

    #[test]
    fn a_blank_capture_is_refused_and_makes_no_page() {
        let db = new_db();
        assert!(save_capture(&db, &CaptureSettings::default(), "  \n ").is_err());
        let store = lock(&db).unwrap();
        let space = store.list_spaces().unwrap().remove(0);
        assert!(store.list_nodes(space.id).unwrap().iter().all(|node| node.title != "Inbox"));
    }

    #[test]
    fn a_capture_goes_to_the_chosen_space_and_page_name() {
        let db = new_db();
        let work = lock(&db).unwrap().create_space("Work", "W").unwrap().id;
        let target = CaptureSettings { space_id: Some(work), page_name: "Jots".to_string(), ..CaptureSettings::default() };
        save_capture(&db, &target, "call Rahim").unwrap();
        let store = lock(&db).unwrap();
        let page = store.list_nodes(work).unwrap().into_iter().find(|node| node.title == "Jots").unwrap();
        assert!(store.get_page(page.id).unwrap().content.contains("call Rahim"));
        let first = store.list_spaces().unwrap().remove(0);
        assert!(store.list_nodes(first.id).unwrap().iter().all(|node| node.title != "Jots"));
    }

    #[test]
    fn a_target_space_that_no_longer_exists_uses_the_first_space() {
        let db = new_db();
        let target = CaptureSettings { space_id: Some(99_999), ..CaptureSettings::default() };
        save_capture(&db, &target, "x").unwrap();
        assert!(inbox_text(&db).contains("x"));
    }
}
