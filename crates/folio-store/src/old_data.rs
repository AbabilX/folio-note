use crate::copy_tree::{copy_without_links, move_into};
use crate::{DATABASE_FILE, Result, now_millis};
use rusqlite::{Connection, OpenFlags};
use std::fs;
use std::path::{Path, PathBuf};

pub const OLD_DATA_FOLDER: &str = "com.lazyhumans.cairn";
pub const OLD_DATABASE_FILE: &str = "cairn.db";
pub const MIGRATED_MARKER: &str = "migrated-from-cairn";

#[derive(Debug, PartialEq, Eq)]
pub enum OldDataCopy {
    NotNeeded,
    Copied,
}

pub fn old_data_dir_beside(new_dir: &Path) -> Option<PathBuf> {
    new_dir.parent().map(|parent| parent.join(OLD_DATA_FOLDER))
}

pub fn copy_old_data(old_dir: &Path, new_dir: &Path) -> Result<OldDataCopy> {
    if new_dir.join(DATABASE_FILE).exists() || !old_dir.join(OLD_DATABASE_FILE).is_file() {
        return Ok(OldDataCopy::NotNeeded);
    }
    let staging = staging_dir(new_dir)?;
    let _ = fs::remove_dir_all(&staging);
    let copied = fill_staging(old_dir, &staging).and_then(|()| move_staging(&staging, new_dir));
    let _ = fs::remove_dir_all(&staging);
    copied.map(|()| OldDataCopy::Copied).map_err(|error| {
        format!("Could not copy your notes from {}: {error}. Your old folder was not changed.", old_dir.display())
    })
}

fn staging_dir(new_dir: &Path) -> Result<PathBuf> {
    let name = new_dir.file_name().ok_or("the new data folder has no name")?;
    Ok(new_dir.with_file_name(format!("{}.migrating", name.to_string_lossy())))
}

fn is_old_database_file(name: &str) -> bool {
    name == OLD_DATABASE_FILE || name.starts_with(&format!("{OLD_DATABASE_FILE}-"))
}

fn fill_staging(old_dir: &Path, staging: &Path) -> Result<()> {
    fs::create_dir_all(staging).map_err(|error| error.to_string())?;
    copy_database(&old_dir.join(OLD_DATABASE_FILE), staging)?;
    for entry in fs::read_dir(old_dir).map_err(|error| error.to_string())? {
        let entry = entry.map_err(|error| error.to_string())?;
        if is_old_database_file(&entry.file_name().to_string_lossy()) {
            continue;
        }
        copy_without_links(&entry.path(), &staging.join(entry.file_name())).map_err(|error| error.to_string())?;
    }
    fs::write(staging.join(MIGRATED_MARKER), format!("{}\n", now_millis())).map_err(|error| error.to_string())
}

fn copy_database(old_file: &Path, staging: &Path) -> Result<()> {
    let snapshot_dir = staging.join("old-database");
    fs::create_dir_all(&snapshot_dir).map_err(|error| error.to_string())?;
    let snapshot = snapshot_dir.join(OLD_DATABASE_FILE);
    fs::copy(old_file, &snapshot).map_err(|error| error.to_string())?;
    let old_wal = old_file.with_file_name(format!("{OLD_DATABASE_FILE}-wal"));
    if old_wal.is_file() {
        fs::copy(&old_wal, snapshot.with_file_name(format!("{OLD_DATABASE_FILE}-wal"))).map_err(|error| error.to_string())?;
    }
    let target = staging.join(DATABASE_FILE).to_string_lossy().into_owned();
    let copy = Connection::open_with_flags(&snapshot, OpenFlags::SQLITE_OPEN_READ_WRITE).map_err(|error| error.to_string())?;
    copy.execute("VACUUM INTO ?1", [target]).map_err(|error| error.to_string())?;
    drop(copy);
    fs::remove_dir_all(&snapshot_dir).map_err(|error| error.to_string())?;
    check_copied_database(&staging.join(DATABASE_FILE))
}

fn check_copied_database(file: &Path) -> Result<()> {
    let copied = Connection::open(file).map_err(|error| error.to_string())?;
    let result: String = copied.query_row("PRAGMA quick_check", [], |row| row.get(0)).map_err(|error| error.to_string())?;
    if result != "ok" {
        return Err(format!("the copied database failed its check: {result}"));
    }
    Ok(())
}

fn move_staging(staging: &Path, new_dir: &Path) -> Result<()> {
    fs::create_dir_all(new_dir).map_err(|error| error.to_string())?;
    for entry in fs::read_dir(staging).map_err(|error| error.to_string())? {
        let entry = entry.map_err(|error| error.to_string())?;
        if entry.file_name() != DATABASE_FILE {
            move_into(&entry.path(), &new_dir.join(entry.file_name())).map_err(|error| error.to_string())?;
        }
    }
    move_into(&staging.join(DATABASE_FILE), &new_dir.join(DATABASE_FILE)).map_err(|error| error.to_string())
}
