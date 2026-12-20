use crate::entry_rules::{DATABASE_ENTRY, FILES_PREFIX, is_stored_file_name};
use crate::stamp::now_seconds;
use crate::zip_out::ZipOut;
use crate::{Result, io_error, locked};
use folio_store::Store;
use std::path::Path;
use std::sync::Mutex;
use std::sync::atomic::{AtomicUsize, Ordering};

static NEXT_COPY: AtomicUsize = AtomicUsize::new(0);

fn stored_file_names(files_dir: &Path) -> Result<Vec<String>> {
    let Ok(entries) = std::fs::read_dir(files_dir) else {
        return Ok(Vec::new());
    };
    let mut names = Vec::new();
    for entry in entries {
        let entry = entry.map_err(|error| io_error("read the files folder", error))?;
        let is_file = entry.file_type().map(|kind| kind.is_file()).unwrap_or(false);
        let name = entry.file_name().to_string_lossy().into_owned();
        if is_file && is_stored_file_name(&name) {
            names.push(name);
        }
    }
    names.sort();
    Ok(names)
}

fn add_everything(zip: &mut ZipOut, database_copy: &Path, files_dir: &Path) -> Result<()> {
    zip.add_file(DATABASE_ENTRY, database_copy)?;
    for name in stored_file_names(files_dir)? {
        zip.add_file(&format!("{FILES_PREFIX}{name}"), &files_dir.join(&name))?;
    }
    Ok(())
}

pub fn create_backup(store: &Mutex<Store>, files_dir: &Path, work_dir: &Path, out: &Path) -> Result<()> {
    std::fs::create_dir_all(work_dir).map_err(|error| io_error("prepare the work folder", error))?;
    let database_copy = work_dir.join(format!("backup-{}-{}-{}.db", std::process::id(), now_seconds(), NEXT_COPY.fetch_add(1, Ordering::SeqCst)));
    let _ = std::fs::remove_file(&database_copy);
    locked(store)?.backup_to(&database_copy)?;
    let outcome = ZipOut::create(out).and_then(|mut zip| match add_everything(&mut zip, &database_copy, files_dir) {
        Ok(()) => zip.finish(),
        Err(error) => {
            zip.abandon();
            Err(error)
        }
    });
    let _ = std::fs::remove_file(&database_copy);
    outcome
}
