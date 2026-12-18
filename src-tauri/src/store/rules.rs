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
