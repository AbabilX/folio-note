use super::{Db, lock};
use crate::store::Node;
use tauri::State;

#[tauri::command]
pub fn list_nodes(db: State<Db>, space_id: i64) -> Result<Vec<Node>, String> {
    lock(&db)?.list_nodes(space_id)
}

#[tauri::command]
pub fn create_node(
    db: State<Db>,
    space_id: i64,
    parent_id: Option<i64>,
    kind: String,
    title: String,
    attachment_id: Option<String>,
) -> Result<Node, String> {
    lock(&db)?.create_node(space_id, parent_id, &kind, &title, attachment_id.as_deref())
}

#[tauri::command]
pub fn rename_node(db: State<Db>, id: i64, title: String, icon: String) -> Result<Node, String> {
    lock(&db)?.rename_node(id, &title, &icon)
}

#[tauri::command]
pub fn move_node(db: State<Db>, id: i64, parent_id: Option<i64>, index: i64) -> Result<(), String> {
    lock(&db)?.move_node(id, parent_id, index)
}

#[tauri::command]
pub fn delete_node(db: State<Db>, id: i64) -> Result<(), String> {
    lock(&db)?.delete_node(id)
}
