use super::{Db, lock};
use folio_store::Node;
use tauri::State;

const DAY_MILLIS: i64 = 24 * 60 * 60 * 1000;
const KEEP_TRASH_DAYS: i64 = 30;

pub fn trash_cutoff() -> i64 {
    folio_store::now_millis() - KEEP_TRASH_DAYS * DAY_MILLIS
}

#[tauri::command]
pub fn trash_node(db: State<Db>, id: i64) -> Result<(), String> {
    lock(&db)?.trash_node(id)
}

#[tauri::command]
pub fn restore_node(db: State<Db>, id: i64) -> Result<Node, String> {
    lock(&db)?.restore_node(id)
}

#[tauri::command]
pub fn list_trash(db: State<Db>, space_id: i64) -> Result<Vec<Node>, String> {
    lock(&db)?.list_trash(space_id)
}
