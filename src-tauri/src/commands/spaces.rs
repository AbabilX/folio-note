use super::{Db, lock};
use crate::store::Space;
use tauri::State;

#[tauri::command]
pub fn list_spaces(db: State<Db>) -> Result<Vec<Space>, String> {
    lock(&db)?.list_spaces()
}

#[tauri::command]
pub fn create_space(db: State<Db>, name: String, icon: String) -> Result<Space, String> {
    lock(&db)?.create_space(&name, &icon)
}

#[tauri::command]
pub fn update_space(db: State<Db>, id: i64, name: String, icon: String) -> Result<Space, String> {
    lock(&db)?.update_space(id, &name, &icon)
}

#[tauri::command]
pub fn delete_space(db: State<Db>, id: i64) -> Result<(), String> {
    lock(&db)?.delete_space(id)
}
