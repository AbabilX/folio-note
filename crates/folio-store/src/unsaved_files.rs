use super::{Result, Store, db_err, files};
use rusqlite::params;
use std::path::Path;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct StoredFile {
    id: String,
    ext: String,
}

impl Store {
    pub fn newest_file_mark(&self) -> Result<i64> {
        self.conn.query_row("SELECT COALESCE(MAX(rowid), 0) FROM attachments", [], |row| row.get(0)).map_err(db_err)
    }

    pub fn files_added_since(&self, mark: i64) -> Result<Vec<StoredFile>> {
        let mut statement = self.conn.prepare("SELECT id, ext FROM attachments WHERE rowid > ?1").map_err(db_err)?;
        let rows = statement.query_map([mark], |row| Ok(StoredFile { id: row.get(0)?, ext: row.get(1)? })).map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }

    fn is_saved_file(&self, file: &StoredFile) -> Result<bool> {
        let sql = "SELECT EXISTS (SELECT 1 FROM attachments WHERE id = ?1 AND ext = ?2)";
        self.conn.query_row(sql, params![file.id, file.ext], |row| row.get(0)).map_err(db_err)
    }

    pub fn remove_unsaved_files(&self, added: &[StoredFile], files_dir: &Path) -> Result<()> {
        if added.is_empty() {
            return Ok(());
        }
        self.in_one_write(|| {
            for file in added {
                if !self.is_saved_file(file)? {
                    let _ = std::fs::remove_file(files::stored_path(files_dir, &file.id, &file.ext));
                }
            }
            Ok(())
        })
    }
}
