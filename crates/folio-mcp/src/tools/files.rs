use super::write::change_body;
use super::file_guard::refuse_private_file;
use super::{Context, args, doc};
use serde_json::{Value, json};
use std::path::PathBuf;

const MAX_FILE_BYTES: u64 = 200 * 1024 * 1024;

pub fn mime_for(name: &str) -> &'static str {
    let ext = name.rsplit_once('.').map(|(_, ext)| ext.to_ascii_lowercase()).unwrap_or_default();
    match ext.as_str() {
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "svg" => "image/svg+xml",
        "pdf" => "application/pdf",
        "csv" => "text/csv",
        "txt" => "text/plain",
        "md" | "markdown" => "text/markdown",
        "json" => "application/json",
        "xlsx" => "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "xls" => "application/vnd.ms-excel",
        "ods" => "application/vnd.oasis.opendocument.spreadsheet",
        _ => "application/octet-stream",
    }
}

fn expand_home(path: &str) -> PathBuf {
    match (path.strip_prefix("~/"), std::env::var_os("HOME")) {
        (Some(rest), Some(home)) => PathBuf::from(home).join(rest),
        _ => PathBuf::from(path),
    }
}

fn read_local_file(path: &str) -> Result<(String, Vec<u8>), String> {
    let full_path = expand_home(path);
    refuse_private_file(&full_path)?;
    let metadata = std::fs::metadata(&full_path).map_err(|_| format!("no file at {path}"))?;
    if metadata.is_dir() {
        return Err(format!("{path} is a folder; attach_file takes one file"));
    }
    if !metadata.is_file() {
        return Err(format!("{path} is not a regular file"));
    }
    if metadata.len() > MAX_FILE_BYTES {
        return Err(format!("{path} is too big (max 200 MB)"));
    }
    let bytes = std::fs::read(&full_path).map_err(|e| format!("cannot read {path}: {e}"))?;
    let name = full_path
        .file_name()
        .map(|name| name.to_string_lossy().to_string())
        .unwrap_or_else(|| "file".to_string());
    Ok((name, bytes))
}

pub fn attach_file(context: &Context, arguments: &Value) -> Result<String, String> {
    let page_id = args::id(arguments, "page_id")?;
    let path = args::text(arguments, "path")?;
    context.store.check_unlocked(page_id)?;
    context.store.get_page(page_id)?;
    let (name, bytes) = read_local_file(path)?;
    add_to_page(context, arguments, page_id, "attach_file", &name, &bytes)
}

/// Saves a file and puts it at the end of a page.
pub fn add_to_page(context: &Context, arguments: &Value, page_id: i64, tool: &str, name: &str, bytes: &[u8]) -> Result<String, String> {
    let attachment = context.store.save_attachment(bytes, name, mime_for(name), context.files_dir)?;
    let block = json!({
        "type": "attachment",
        "attrs": {
            "id": attachment.id,
            "name": attachment.name,
            "kind": attachment.kind,
            "mime": attachment.mime,
            "size": attachment.size
        }
    });
    let added = json!({ "type": "doc", "content": [block] });
    let (page, _) = change_body(context, arguments, page_id, tool, |before| Ok(doc::append(&doc::parse(before)?, &added)))?;
    Ok(format!(
        "Attached {} ({} bytes, {}) to page {page_id} \"{}\". Attachment id: {}",
        attachment.name, attachment.size, attachment.kind, page.title, attachment.id
    ))
}

#[cfg(test)]
mod tests {
    use super::mime_for;

    #[test]
    fn guesses_mime_from_extension() {
        assert_eq!(mime_for("Report.PDF"), "application/pdf");
        assert_eq!(mime_for("photo.jpeg"), "image/jpeg");
        assert_eq!(mime_for("noext"), "application/octet-stream");
    }
}
