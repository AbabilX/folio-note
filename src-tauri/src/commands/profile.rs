use super::{Db, lock};
use folio_store::Profile;
use tauri::State;

#[tauri::command]
pub fn get_profile(db: State<Db>) -> Result<Option<Profile>, String> {
    lock(&db)?.get_profile()
}

#[tauri::command]
pub fn save_profile(db: State<Db>, name: String, avatar_attachment: Option<String>) -> Result<Profile, String> {
    lock(&db)?.save_profile(&name, avatar_attachment.as_deref())
}
