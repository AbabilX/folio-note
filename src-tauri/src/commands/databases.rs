use super::{Db, lock};
use folio_store::{DatabaseField, DatabaseSnapshot, DatabaseViewInfo, FieldOption, Node, RowFields};
use tauri::State;

#[tauri::command]
pub fn list_databases(db: State<Db>) -> Result<Vec<i64>, String> {
    lock(&db)?.list_databases()
}

#[tauri::command]
pub fn create_database(db: State<Db>, space_id: i64, parent_id: Option<i64>, title: String) -> Result<Node, String> {
    lock(&db)?.create_database(space_id, parent_id, &title)
}

#[tauri::command]
pub fn make_database(db: State<Db>, page_id: i64) -> Result<Node, String> {
    lock(&db)?.make_database(page_id)
}

#[tauri::command(async)]
pub fn get_database(db: State<Db>, page_id: i64) -> Result<DatabaseSnapshot, String> {
    lock(&db)?.get_database(page_id)
}

#[tauri::command]
pub fn get_row_fields(db: State<Db>, page_id: i64) -> Result<Option<RowFields>, String> {
    lock(&db)?.get_row_fields(page_id)
}

#[tauri::command]
pub fn set_row_value(db: State<Db>, page_id: i64, field_id: i64, value: Option<String>) -> Result<(), String> {
    lock(&db)?.set_row_value(page_id, field_id, value.as_deref())
}

#[tauri::command]
pub fn add_database_field(db: State<Db>, database_id: i64, name: String, kind: String) -> Result<DatabaseField, String> {
    lock(&db)?.add_database_field(database_id, &name, &kind)
}

#[tauri::command]
pub fn update_database_field(db: State<Db>, id: i64, name: String, options: Vec<FieldOption>) -> Result<DatabaseField, String> {
    lock(&db)?.update_database_field(id, &name, &options)
}

#[tauri::command]
pub fn move_database_field(db: State<Db>, id: i64, index: i64) -> Result<(), String> {
    lock(&db)?.move_database_field(id, index)
}

#[tauri::command]
pub fn delete_database_field(db: State<Db>, id: i64) -> Result<(), String> {
    lock(&db)?.delete_database_field(id)
}

#[tauri::command]
pub fn add_database_view(db: State<Db>, database_id: i64, kind: String, name: String, config: String) -> Result<DatabaseViewInfo, String> {
    lock(&db)?.add_database_view(database_id, &kind, &name, &config)
}

#[tauri::command]
pub fn update_database_view(db: State<Db>, id: i64, name: String, config: String) -> Result<DatabaseViewInfo, String> {
    lock(&db)?.update_database_view(id, &name, &config)
}

#[tauri::command]
pub fn move_database_view(db: State<Db>, id: i64, index: i64) -> Result<(), String> {
    lock(&db)?.move_database_view(id, index)
}

#[tauri::command]
pub fn delete_database_view(db: State<Db>, id: i64) -> Result<(), String> {
    lock(&db)?.delete_database_view(id)
}
