use super::{Db, lock};
use folio_store::TaskEntry;
use tauri::State;

#[tauri::command(async)]
pub fn list_page_tasks(db: State<Db>, space_id: Option<i64>) -> Result<Vec<TaskEntry>, String> {
    lock(&db)?.list_page_tasks(space_id)
}

#[tauri::command]
pub fn set_page_task(db: State<Db>, page_id: i64, index: usize, text: String, done: bool) -> Result<(), String> {
    lock(&db)?.set_page_task(page_id, index, &text, done)
}

#[tauri::command]
pub fn set_page_task_date(db: State<Db>, page_id: i64, index: usize, text: String, date: Option<String>) -> Result<(), String> {
    lock(&db)?.set_page_task_date(page_id, index, &text, date.as_deref())
}

#[tauri::command]
pub fn add_page_task(db: State<Db>, space_id: i64, text: String, date: Option<String>) -> Result<TaskEntry, String> {
    lock(&db)?.add_page_task(space_id, &text, date.as_deref())
}
