use super::headers::{header_text, percent_decode};
use super::{Db, FilesDir, lock};
use crate::store::Attachment;
use tauri::State;
use tauri::ipc::{InvokeBody, Request};

#[tauri::command]
pub async fn save_attachment(
    request: Request<'_>,
    db: State<'_, Db>,
    files_dir: State<'_, FilesDir>,
) -> Result<Attachment, String> {
    let InvokeBody::Raw(bytes) = request.body() else {
        return Err("expected the raw file bytes".to_string());
    };
    let name = percent_decode(&header_text(&request, "x-file-name"));
    let mime = header_text(&request, "x-file-type");
    lock(&db)?.save_attachment(bytes, &name, &mime, &files_dir.0)
}

#[tauri::command]
pub fn get_attachment(
    db: State<Db>,
    files_dir: State<FilesDir>,
    id: String,
) -> Result<Attachment, String> {
    lock(&db)?.get_attachment(&id, &files_dir.0)
}
