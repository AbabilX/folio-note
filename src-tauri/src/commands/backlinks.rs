use super::{Db, lock};
use folio_store::Backlinks;
use tauri::State;

const MAX_BACKLINKS: usize = 200;

#[tauri::command]
pub fn get_backlinks(db: State<Db>, page_id: i64, limit: Option<usize>) -> Result<Backlinks, String> {
    let limit = limit.unwrap_or(MAX_BACKLINKS).clamp(1, MAX_BACKLINKS);
    lock(&db)?.backlinks(page_id, limit)
}
