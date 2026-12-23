//! Connect, disconnect and status for Claude Desktop (see desktop_config.rs for the JSON rules).
use super::desktop_config::{has_folio_server, with_folio_server, without_folio_server};
use super::link_status::LinkContext;
use super::safe_write::{keep_backup, real_path, write_atomic};
use std::path::PathBuf;

fn config_file(context: &LinkContext) -> Result<PathBuf, String> {
    context.desktop_config_file().ok_or_else(|| "Claude Desktop's settings folder cannot be found".to_string())
}

pub fn is_installed(context: &LinkContext) -> bool {
    context.desktop_config_file().and_then(|file| file.parent().map(|folder| folder.is_dir())).unwrap_or(false)
}

pub fn is_connected(context: &LinkContext) -> bool {
    let Some(file) = context.desktop_config_file() else { return false };
    std::fs::read_to_string(real_path(&file)).is_ok_and(|text| has_folio_server(&text, &context.mcp_path))
}

fn read_current(file: &std::path::Path) -> Result<String, String> {
    match std::fs::read_to_string(file) {
        Ok(text) => Ok(text),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(String::new()),
        Err(error) => Err(format!("cannot read {}: {error}", file.display())),
    }
}

fn change_config(context: &LinkContext, change: impl Fn(&str) -> Result<String, String>) -> Result<(), String> {
    let file = real_path(&config_file(context)?);
    let current = read_current(&file)?;
    let next = change(&current).map_err(|problem| format!("{problem}. Folio Note changed nothing: {}", file.display()))?;
    if next == current {
        return Ok(());
    }
    keep_backup(&file)?;
    write_atomic(&file, &next)
}

pub fn connect(context: &LinkContext) -> Result<(), String> {
    if !is_installed(context) {
        return Err("Claude Desktop is not installed on this computer".to_string());
    }
    change_config(context, |text| with_folio_server(text, &context.mcp_path))
}

pub fn disconnect(context: &LinkContext) -> Result<(), String> {
    let file = config_file(context)?;
    if !real_path(&file).exists() {
        return Ok(());
    }
    change_config(context, without_folio_server)
}
