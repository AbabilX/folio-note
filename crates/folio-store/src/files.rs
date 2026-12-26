use super::Result;
use sha2::{Digest, Sha256};
use std::path::{Path, PathBuf};

pub fn sha256_hex(bytes: &[u8]) -> String {
    Sha256::digest(bytes)
        .iter()
        .map(|byte| format!("{byte:02x}"))
        .collect()
}

pub fn clean_name(name: &str) -> String {
    let kept: String = name
        .chars()
        .filter(|c| *c != '/' && *c != '\\' && !c.is_control())
        .collect();
    let cleaned: String = kept.trim().chars().take(200).collect();
    if cleaned.is_empty() {
        return "file".to_string();
    }
    cleaned
}

pub fn extension_of(name: &str) -> String {
    let Some((_, ext)) = name.rsplit_once('.') else {
        return "bin".to_string();
    };
    let length_ok = (1..=8).contains(&ext.len());
    if length_ok && ext.chars().all(|c| c.is_ascii_alphanumeric()) {
        return ext.to_ascii_lowercase();
    }
    "bin".to_string()
}

pub fn kind_of(ext: &str) -> &'static str {
    match ext {
        "png" | "jpg" | "jpeg" | "gif" | "webp" => "image",
        "pdf" => "pdf",
        "xlsx" | "xls" | "csv" | "ods" => "sheet",
        "docx" => "doc",
        _ => "other",
    }
}

fn is_mime_part(part: &str) -> bool {
    let safe = |c: char| c.is_ascii_alphanumeric() || "!#$&^_.+-".contains(c);
    !part.is_empty() && part.len() <= 64 && part.chars().all(safe)
}

pub fn clean_mime(mime: &str) -> String {
    let fallback = "application/octet-stream".to_string();
    let Some((kind, subtype)) = mime.split_once('/') else {
        return fallback;
    };
    if is_mime_part(kind) && is_mime_part(subtype) {
        return mime.to_string();
    }
    fallback
}

pub fn stored_path(files_dir: &Path, id: &str, ext: &str) -> PathBuf {
    files_dir.join(format!("{id}.{ext}"))
}

pub fn partial_path(path: &Path) -> PathBuf {
    let ext = path.extension().and_then(|ext| ext.to_str()).unwrap_or("bin");
    path.with_extension(format!("{ext}.partial"))
}

pub fn write_once(path: &Path, bytes: &[u8]) -> Result<()> {
    if path.exists() {
        return Ok(());
    }
    let io_err = |e: std::io::Error| format!("file: {e}");
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir).map_err(io_err)?;
    }
    let partial = partial_path(path);
    std::fs::write(&partial, bytes).map_err(io_err)?;
    std::fs::rename(&partial, path).map_err(io_err)
}
