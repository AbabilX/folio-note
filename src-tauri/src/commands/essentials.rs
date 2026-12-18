use super::{Db, lock};
use folio_store::Node;
use tauri::State;

#[tauri::command]
pub fn list_essentials(db: State<Db>) -> Result<Vec<Node>, String> {
    lock(&db)?.list_essentials()
}

#[tauri::command]
pub fn pin_essential(db: State<Db>, node_id: i64) -> Result<Vec<Node>, String> {
    let store = lock(&db)?;
    store.pin_essential(node_id)?;
    store.list_essentials()
}

#[tauri::command]
pub fn unpin_essential(db: State<Db>, node_id: i64) -> Result<Vec<Node>, String> {
    let store = lock(&db)?;
    store.unpin_essential(node_id)?;
    store.list_essentials()
}

#[tauri::command]
pub fn move_essential(db: State<Db>, node_id: i64, index: i64) -> Result<Vec<Node>, String> {
    let store = lock(&db)?;
    store.move_essential(node_id, index)?;
    store.list_essentials()
}
