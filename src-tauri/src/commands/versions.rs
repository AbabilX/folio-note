use super::{Db, lock};
use cairn_store::{Node, Page, PageVersion, PageVersionBody};
use tauri::State;

#[tauri::command]
pub fn set_locked(db: State<Db>, id: i64, locked: bool) -> Result<Node, String> {
    lock(&db)?.set_locked(id, locked)
}

#[tauri::command]
pub fn set_layout(db: State<Db>, id: i64, layout: String) -> Result<Node, String> {
    lock(&db)?.set_layout(id, &layout)
}

#[tauri::command]
pub fn list_versions(db: State<Db>, page_id: i64) -> Result<Vec<PageVersion>, String> {
    lock(&db)?.list_versions(page_id)
}

#[tauri::command]
pub fn get_version(db: State<Db>, id: i64) -> Result<PageVersionBody, String> {
    lock(&db)?.get_version(id)
}

#[tauri::command]
pub fn restore_version(db: State<Db>, id: i64) -> Result<Page, String> {
    lock(&db)?.restore_version(id)
}
