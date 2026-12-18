use super::{Db, lock};
use crate::store::Page;
use tauri::State;

#[tauri::command]
pub fn get_page(db: State<Db>, id: i64) -> Result<Page, String> {
    lock(&db)?.get_page(id)
}

#[tauri::command]
pub fn save_page(db: State<Db>, id: i64, content: String) -> Result<(), String> {
    lock(&db)?.save_page(id, &content)
}
