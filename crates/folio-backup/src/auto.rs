use crate::rotate::{backup_file_name, name_seconds, our_backups, rotate};
use crate::stamp::local_now_seconds;
use crate::{Result, create_backup, io_error};
use folio_store::Store;
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::sync::Mutex;

pub const AUTO_PREFIX: &str = "folio-auto-backup";
pub const KEEP_AUTO_BACKUPS: usize = 5;
const WEEK_SECONDS: i64 = 7 * 24 * 3600;

#[derive(Debug, Default, Clone, PartialEq, Serialize, Deserialize)]
pub struct AutoSettings {
    pub enabled: bool,
    pub folder: String,
}

pub fn load_settings(file: &Path) -> AutoSettings {
    std::fs::read_to_string(file).ok().and_then(|text| serde_json::from_str(&text).ok()).unwrap_or_default()
}

pub fn save_settings(file: &Path, settings: &AutoSettings) -> Result<()> {
    let text = serde_json::to_string(settings).map_err(|error| error.to_string())?;
    std::fs::write(file, text).map_err(|error| io_error("save the backup settings", error))
}

pub fn newest_backup_time(folder: &Path) -> Option<i64> {
    let names = our_backups(folder, AUTO_PREFIX).ok()?;
    names.first().and_then(|name| name_seconds(AUTO_PREFIX, name))
}

pub fn is_due(folder: &Path, now: i64) -> bool {
    newest_backup_time(folder).is_none_or(|newest| now - newest >= WEEK_SECONDS)
}

pub fn run_if_due(store: &Mutex<Store>, files_dir: &Path, work_dir: &Path, settings: &AutoSettings, now: i64) -> Result<Option<PathBuf>> {
    let folder = Path::new(&settings.folder);
    if !settings.enabled || settings.folder.is_empty() || !folder.is_dir() || !is_due(folder, now) {
        return Ok(None);
    }
    let target = folder.join(backup_file_name(AUTO_PREFIX, now));
    create_backup(store, files_dir, work_dir, &target)?;
    rotate(folder, AUTO_PREFIX, KEEP_AUTO_BACKUPS)?;
    Ok(Some(target))
}

pub fn run_now_if_due(store: &Mutex<Store>, files_dir: &Path, work_dir: &Path, settings: &AutoSettings) -> Result<Option<PathBuf>> {
    run_if_due(store, files_dir, work_dir, settings, local_now_seconds())
}
