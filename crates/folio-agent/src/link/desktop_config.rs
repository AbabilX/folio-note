//! Claude Desktop has no command line and no rules file: Folio Note is added by
//! editing one entry in its JSON settings file. This file holds the pure parts
//! (where the file lives, and how the JSON text changes). Nothing here touches the disk.
use super::targets::SERVER_NAME;
use serde_json::{Map, Value, json};
use std::path::{Path, PathBuf};

const SERVERS_KEY: &str = "mcpServers";
const FILE_NAME: &str = "claude_desktop_config.json";

/// macOS: ~/Library/Application Support/Claude. Windows: %APPDATA%\Claude.
pub fn desktop_config_file(home: &Path, app_data: Option<&Path>, windows: bool) -> Option<PathBuf> {
    let folder = match windows {
        true => app_data?.join("Claude"),
        false => home.join("Library/Application Support/Claude"),
    };
    Some(folder.join(FILE_NAME))
}

fn parse_root(text: &str) -> Result<Map<String, Value>, String> {
    if text.trim().is_empty() {
        return Ok(Map::new());
    }
    match serde_json::from_str::<Value>(text) {
        Ok(Value::Object(root)) => Ok(root),
        Ok(_) => Err(format!("{FILE_NAME} is not a JSON object")),
        Err(error) => Err(format!("{FILE_NAME} is not valid JSON ({error})")),
    }
}

fn servers_of(root: &mut Map<String, Value>) -> Result<&mut Map<String, Value>, String> {
    root.entry(SERVERS_KEY).or_insert_with(|| json!({})).as_object_mut().ok_or_else(|| format!("\"{SERVERS_KEY}\" in {FILE_NAME} is not an object"))
}

fn to_text(root: Map<String, Value>) -> String {
    format!("{}\n", serde_json::to_string_pretty(&Value::Object(root)).unwrap_or_default())
}

pub fn with_folio_server(text: &str, mcp_path: &Path) -> Result<String, String> {
    let mut root = parse_root(text)?;
    let entry = json!({ "command": mcp_path.to_string_lossy(), "args": [] });
    servers_of(&mut root)?.insert(SERVER_NAME.to_string(), entry);
    Ok(to_text(root))
}

pub fn without_folio_server(text: &str) -> Result<String, String> {
    let mut root = parse_root(text)?;
    let Some(servers) = root.get_mut(SERVERS_KEY).and_then(Value::as_object_mut) else { return Ok(text.to_string()) };
    if servers.shift_remove(SERVER_NAME).is_none() {
        return Ok(text.to_string());
    }
    Ok(to_text(root))
}

pub fn has_folio_server(text: &str, mcp_path: &Path) -> bool {
    let Ok(root) = parse_root(text) else { return false };
    let command = root.get(SERVERS_KEY).and_then(|servers| servers.get(SERVER_NAME)).and_then(|entry| entry.get("command"));
    command.and_then(Value::as_str) == Some(&mcp_path.to_string_lossy())
}
