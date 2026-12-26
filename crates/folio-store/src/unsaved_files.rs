use super::{Result, Store, db_err, files};
use rusqlite::params;
use std::io::ErrorKind;
use std::path::{Path, PathBuf};
use std::time::Duration;

const MARKS_FOLDER: &str = ".unsaved";
const ID_LENGTH: usize = 64;

struct MarkedFile {
    id: String,
    ext: String,
    mark: PathBuf,
}

fn io_err(error: std::io::Error) -> String {
    format!("file: {error}")
}

fn marked_file(mark: PathBuf) -> Option<MarkedFile> {
    let (id, ext) = mark.file_name()?.to_str()?.split_once('.')?;
    let is_id = id.len() == ID_LENGTH && id.chars().all(|c| c.is_ascii_hexdigit());
    let is_ext = files::extension_of(&format!("x.{ext}")) == ext;
    let (id, ext) = (id.to_string(), ext.to_string());
    (is_id && is_ext).then_some(MarkedFile { id, ext, mark })
}

fn marked_files(folder: &Path) -> Vec<MarkedFile> {
    let entries = std::fs::read_dir(folder).into_iter().flatten().flatten();
    entries.filter_map(|entry| marked_file(entry.path())).collect()
}

fn remove_if_there(path: &Path) -> Result<()> {
    match std::fs::remove_file(path) {
        Err(error) if error.kind() != ErrorKind::NotFound => Err(io_err(error)),
        _ => Ok(()),
    }
}

impl Store {
    pub(super) fn is_inside_a_write(&self) -> bool {
        !self.conn.is_autocommit()
    }

    pub(super) fn mark_unsaved(&self, files_dir: &Path, id: &str, ext: &str) -> Result<()> {
        if files::stored_path(files_dir, id, ext).exists() {
            return Ok(());
        }
        let folder = files_dir.join(MARKS_FOLDER);
        std::fs::create_dir_all(&folder).map_err(io_err)?;
        std::fs::write(folder.join(format!("{id}.{ext}")), b"").map_err(io_err)
    }

    fn is_saved_file(&self, file: &MarkedFile) -> Result<bool> {
        let sql = "SELECT EXISTS (SELECT 1 FROM attachments WHERE id = ?1 AND ext = ?2)";
        self.conn.query_row(sql, params![file.id, file.ext], |row| row.get(0)).map_err(db_err)
    }

    fn settle_one(&self, file: &MarkedFile, files_dir: &Path) -> Result<()> {
        let stored = files::stored_path(files_dir, &file.id, &file.ext);
        remove_if_there(&files::partial_path(&stored))?;
        if !self.is_saved_file(file)? {
            remove_if_there(&stored)?;
        }
        remove_if_there(&file.mark)
    }

    pub fn settle_unsaved_files(&self, files_dir: &Path) -> Result<()> {
        let folder = files_dir.join(MARKS_FOLDER);
        if !folder.exists() {
            return Ok(());
        }
        self.in_one_write(|| {
            marked_files(&folder).iter().try_for_each(|file| self.settle_one(file, files_dir))?;
            let _ = std::fs::remove_dir(&folder);
            Ok(())
        })
    }

    pub fn settle_unsaved_files_if_free(&self, files_dir: &Path) {
        let Ok(wait) = self.conn.pragma_query_value(None, "busy_timeout", |row| row.get::<_, i64>(0)) else {
            return;
        };
        if self.conn.busy_timeout(Duration::ZERO).is_ok() {
            let _ = self.settle_unsaved_files(files_dir);
        }
        let _ = self.conn.busy_timeout(Duration::from_millis(wait.max(0) as u64));
    }
}
