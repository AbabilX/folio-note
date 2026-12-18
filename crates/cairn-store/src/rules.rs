use crate::icon_gallery;

pub fn text(value: &str, max: usize, what: &str) -> Result<String, String> {
    let trimmed: String = value.trim().chars().take(max).collect();
    if trimmed.is_empty() {
        return Err(format!("{what} is empty"));
    }
    Ok(trimmed)
}

pub fn icon(value: &str) -> String {
    value.trim().chars().take(16).collect()
}

pub const IMAGE_ICON_PREFIX: &str = "img:";

pub fn image_icon_id(value: &str) -> Option<&str> {
    let id = value.strip_prefix(IMAGE_ICON_PREFIX)?;
    let is_sha256 = id.len() == 64 && id.chars().all(|c| matches!(c, '0'..='9' | 'a'..='f'));
    is_sha256.then_some(id)
}

pub fn node_icon(value: &str) -> Result<String, String> {
    let trimmed = value.trim();
    if trimmed.starts_with(IMAGE_ICON_PREFIX) {
        return image_icon_id(trimmed)
            .map(|_| trimmed.to_string())
            .ok_or_else(|| "bad image icon".to_string());
    }
    if !trimmed.starts_with(icon_gallery::PREFIX) {
        return Ok(icon(trimmed));
    }
    if icon_gallery::is_gallery_icon(trimmed) {
        return Ok(trimmed.to_string());
    }
    Err("unknown gallery icon".to_string())
}

pub fn title(value: &str) -> String {
    let trimmed: String = value.trim().chars().take(200).collect();
    if trimmed.is_empty() {
        return "Untitled".to_string();
    }
    trimmed
}

pub fn node_kind(value: &str) -> Result<&'static str, String> {
    match value {
        "folder" => Ok("folder"),
        "page" => Ok("page"),
        "file" => Ok("file"),
        _ => Err(format!("unknown node kind: {value}")),
    }
}

pub const MAX_DEPTH: i64 = 8;

pub fn too_deep_message() -> String {
    format!("Pages can be nested {MAX_DEPTH} levels deep at most")
}

pub const LOCKED_MESSAGE: &str = "This page is locked in Folio Note";

pub const MAX_LAYOUT_CHARS: usize = 500;
