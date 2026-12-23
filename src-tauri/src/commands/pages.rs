use super::{Db, lock};
use folio_store::Page;
use tauri::State;

#[tauri::command]
pub fn get_page(db: State<Db>, id: i64) -> Result<Page, String> {
    lock(&db)?.get_page(id)
}

#[tauri::command]
pub fn save_page(db: State<Db>, id: i64, content: String, expected: Option<String>) -> Result<Option<String>, String> {
    let store = lock(&db)?;
    match expected {
        Some(expected) => store.save_page_if_unchanged(id, &expected, &content),
        None => store.save_page_over(id, &content).map(|()| None),
    }
}
