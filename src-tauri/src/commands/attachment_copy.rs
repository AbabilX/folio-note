use super::export_name::safe_file_name;
use super::{Db, FilesDir, lock};
use tauri::{State, WebviewWindow};
use tauri_plugin_dialog::DialogExt;

const ATTACHMENT_ID_LENGTH: usize = 64;

pub fn is_attachment_id(id: &str) -> bool {
    id.len() == ATTACHMENT_ID_LENGTH && id.bytes().all(|byte| matches!(byte, b'0'..=b'9' | b'a'..=b'f'))
}

#[tauri::command]
pub async fn save_attachment_copy(
    window: WebviewWindow,
    db: State<'_, Db>,
    files_dir: State<'_, FilesDir>,
    attachment_id: String,
) -> Result<bool, String> {
    if !is_attachment_id(&attachment_id) {
        return Err("this file could not be found".to_string());
    }
    let attachment = lock(&db)?.get_attachment(&attachment_id, &files_dir.0)?;
    let picked = window
        .dialog()
        .file()
        .set_parent(&window)
        .set_file_name(safe_file_name(&attachment.name))
        .blocking_save_file();
    let Some(picked) = picked else {
        return Ok(false);
    };
    let path = picked.into_path().map_err(|error| error.to_string())?;
    std::fs::copy(&attachment.path, &path).map_err(|error| format!("could not save the file: {error}"))?;
    Ok(true)
}

#[cfg(test)]
mod tests {
    use super::is_attachment_id;

    #[test]
    fn accepts_a_sha256_hex_id() {
        assert!(is_attachment_id(&"a1".repeat(32)));
    }

    #[test]
    fn refuses_paths_and_odd_ids() {
        assert!(!is_attachment_id("../../etc/passwd"));
        assert!(!is_attachment_id(""));
        assert!(!is_attachment_id(&"A1".repeat(32)));
        assert!(!is_attachment_id(&"a1".repeat(31)));
        assert!(!is_attachment_id(&format!("{}/x", "a".repeat(62))));
        assert!(!is_attachment_id(&"g".repeat(64)));
    }
}
