use super::{Db, lock};
use folio_store::FileMap;
use tauri::State;

#[tauri::command]
pub fn get_file_map(db: State<Db>, space_id: Option<i64>) -> Result<FileMap, String> {
    lock(&db)?.get_file_map(space_id)
}
