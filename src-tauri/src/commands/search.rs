use super::{Db, lock};
use folio_store::TextMatch;
use tauri::State;

const DEFAULT_LIMIT: i64 = 20;

#[tauri::command]
pub fn search_pages(
    db: State<Db>,
    query: String,
    space_id: Option<i64>,
    limit: Option<i64>,
    offset: Option<i64>,
) -> Result<Vec<TextMatch>, String> {
    lock(&db)?.search_text(&query, space_id, limit.unwrap_or(DEFAULT_LIMIT), offset.unwrap_or(0))
}
