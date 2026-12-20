use super::{Db, lock};
use folio_store::{DailyNote, Moment, Node};
use tauri::State;

#[tauri::command]
pub fn list_templates(db: State<Db>) -> Result<Vec<Node>, String> {
    lock(&db)?.list_templates()
}

#[tauri::command]
pub fn set_template(db: State<Db>, id: i64, on: bool) -> Result<Vec<Node>, String> {
    let store = lock(&db)?;
    store.set_template(id, on)?;
    store.list_templates()
}

#[tauri::command]
pub fn add_starter_templates(db: State<Db>, space_id: i64) -> Result<Vec<Node>, String> {
    let store = lock(&db)?;
    store.add_starter_templates(space_id)?;
    store.list_templates()
}

#[tauri::command]
pub fn create_from_template(
    db: State<Db>,
    template_id: i64,
    space_id: i64,
    parent_id: Option<i64>,
    title: Option<String>,
    date: String,
    time: String,
) -> Result<Node, String> {
    let moment = Moment::checked(&date, &time)?;
    lock(&db)?.create_from_template(template_id, space_id, parent_id, title.as_deref(), &moment)
}

#[tauri::command]
pub fn open_daily_note(db: State<Db>, space_id: i64, date: String, time: String) -> Result<DailyNote, String> {
    let moment = Moment::checked(&date, &time)?;
    lock(&db)?.open_daily_note(space_id, &moment)
}
