use crate::entry_rules::{EntryKind, MAX_ENTRIES, MAX_TOTAL_BYTES, classify, size_limit};
use crate::rotate::{backup_file_name, rotate};
use crate::stamp::{local_now_seconds, now_seconds};
use crate::{Result, create_backup, io_error, locked};
use folio_store::Store;
use std::fs::File;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use zip::ZipArchive;

const SAFETY_PREFIX: &str = "folio-before-restore";
const SAFETY_KEEP: usize = 3;
const DATABASE_FILE: &str = "folio.db";

#[derive(Debug, PartialEq)]
pub struct BackupSummary {
    pub files: usize,
    pub bytes: u64,
}

fn open_archive(path: &Path) -> Result<ZipArchive<File>> {
    let file = File::open(path).map_err(|error| io_error("open the backup", error))?;
    ZipArchive::new(file).map_err(|_| "this is not a Folio Note backup".to_string())
}

fn entry_kind(name: &str, size: u64, is_dir: bool) -> Result<EntryKind> {
    let kind = classify(name).filter(|_| !is_dir).ok_or("this backup holds files Folio Note does not expect")?;
    if size > size_limit(&kind) {
        return Err("this backup holds a file that is too big".to_string());
    }
    Ok(kind)
}

pub fn inspect_backup(path: &Path) -> Result<BackupSummary> {
    let mut archive = open_archive(path)?;
    if archive.len() > MAX_ENTRIES {
        return Err("this backup holds too many files".to_string());
    }
    let (mut files, mut bytes, mut has_database) = (0, 0u64, false);
    for index in 0..archive.len() {
        let entry = archive.by_index(index).map_err(|_| "this backup is damaged".to_string())?;
        let name = entry.name().map_err(|_| "this backup is damaged".to_string())?.into_owned();
        let kind = entry_kind(&name, entry.size(), entry.is_dir())?;
        bytes += entry.size();
        match kind {
            EntryKind::Database if has_database => return Err("this backup is damaged".to_string()),
            EntryKind::Database => has_database = true,
            EntryKind::StoredFile => files += 1,
        }
    }
    if !has_database || bytes > MAX_TOTAL_BYTES {
        return Err("this is not a Folio Note backup".to_string());
    }
    Ok(BackupSummary { files, bytes })
}

fn extract_entry(entry: &mut impl Read, limit: u64, expected: u64, target: &Path) -> Result<()> {
    let mut out = File::create(target).map_err(|error| io_error("unpack the backup", error))?;
    let copied = std::io::copy(&mut entry.take(limit + 1), &mut out).map_err(|_| "this backup is damaged".to_string())?;
    if copied != expected {
        return Err("this backup is damaged".to_string());
    }
    Ok(())
}

fn unpack(archive_path: &Path, staging: &Path) -> Result<PathBuf> {
    let mut archive = open_archive(archive_path)?;
    std::fs::create_dir_all(staging.join("files")).map_err(|error| io_error("prepare the restore", error))?;
    for index in 0..archive.len() {
        let mut entry = archive.by_index(index).map_err(|_| "this backup is damaged".to_string())?;
        let name = entry.name().map_err(|_| "this backup is damaged".to_string())?.into_owned();
        let size = entry.size();
        let kind = entry_kind(&name, size, entry.is_dir())?;
        extract_entry(&mut entry, size_limit(&kind), size, &staging.join(&name))?;
    }
    Ok(staging.join(DATABASE_FILE))
}

fn move_files_in(staging: &Path, files_dir: &Path) -> Result<()> {
    std::fs::create_dir_all(files_dir).map_err(|error| io_error("prepare the files folder", error))?;
    for entry in std::fs::read_dir(staging.join("files")).map_err(|error| io_error("read the restore", error))? {
        let entry = entry.map_err(|error| io_error("read the restore", error))?;
        let target = files_dir.join(entry.file_name());
        if !target.exists() {
            std::fs::copy(entry.path(), &target).map_err(|error| io_error("restore a file", error))?;
        }
    }
    Ok(())
}

fn safety_backup(store: &Mutex<Store>, files_dir: &Path, work_dir: &Path, safety_dir: &Path) -> Result<()> {
    std::fs::create_dir_all(safety_dir).map_err(|error| io_error("prepare the safety backup", error))?;
    let target = safety_dir.join(backup_file_name(SAFETY_PREFIX, local_now_seconds()));
    create_backup(store, files_dir, work_dir, &target)?;
    rotate(safety_dir, SAFETY_PREFIX, SAFETY_KEEP).map(|_| ())
}

pub fn restore_backup(store: &Mutex<Store>, files_dir: &Path, work_dir: &Path, safety_dir: &Path, archive: &Path) -> Result<()> {
    inspect_backup(archive)?;
    let staging = work_dir.join(format!("restore-{}-{}", std::process::id(), now_seconds()));
    let _ = std::fs::remove_dir_all(&staging);
    let outcome = unpack(archive, &staging).and_then(|database| {
        Store::check_backup_file(&database)?;
        safety_backup(store, files_dir, work_dir, safety_dir)?;
        move_files_in(&staging, files_dir)?;
        locked(store)?.restore_from(&database)
    });
    let _ = std::fs::remove_dir_all(&staging);
    outcome
}
