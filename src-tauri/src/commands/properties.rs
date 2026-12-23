use super::{Db, lock};
use folio_store::{Node, PageFilter, PageProperties, PropertiesChange, TagCount};
use tauri::State;

#[tauri::command]
pub fn get_page_properties(db: State<Db>, page_id: i64) -> Result<PageProperties, String> {
    lock(&db)?.page_properties(page_id)
}

#[tauri::command]
pub fn set_page_properties(db: State<Db>, page_id: i64, change: PropertiesChange) -> Result<PageProperties, String> {
    lock(&db)?.set_page_properties(page_id, &change)
}

#[tauri::command]
pub fn list_tags(db: State<Db>, space_id: Option<i64>) -> Result<Vec<TagCount>, String> {
    lock(&db)?.list_tags(space_id)
}

#[tauri::command]
pub fn find_pages(db: State<Db>, tag: Option<String>, status: Option<String>, space_id: Option<i64>) -> Result<Vec<Node>, String> {
    lock(&db)?.find_pages(&PageFilter { tag, status, space_id, limit: None })
}
