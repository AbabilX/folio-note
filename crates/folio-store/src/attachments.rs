use super::{Result, Store, db_err, files, now_millis};
use rusqlite::{OptionalExtension, params};
use serde::Serialize;
use std::path::Path;

const MAX_FILE_BYTES: usize = 200 * 1024 * 1024;

#[derive(Debug, Clone, Serialize)]
pub struct Attachment {
    pub id: String,
    pub name: String,
    pub mime: String,
    pub size: i64,
    pub kind: String,
    pub path: String,
}

struct StoredRow {
    attachment: Attachment,
    ext: String,
}

impl Store {
    fn find_attachment(&self, id: &str, files_dir: &Path) -> Result<Option<StoredRow>> {
        self.conn
            .query_row(
                "SELECT id, name, mime, size, kind, ext FROM attachments WHERE id = ?1",
                [id],
                |row| {
                    let id: String = row.get(0)?;
                    let ext: String = row.get(5)?;
                    let path = files::stored_path(files_dir, &id, &ext);
                    let attachment = Attachment {
                        id,
                        name: row.get(1)?,
                        mime: row.get(2)?,
                        size: row.get(3)?,
                        kind: row.get(4)?,
                        path: path.to_string_lossy().to_string(),
                    };
                    Ok(StoredRow { attachment, ext })
                },
            )
            .optional()
            .map_err(db_err)
    }

    pub(super) fn attachment_exists(&self, id: &str) -> Result<()> {
        let found: bool = self
            .conn
            .query_row("SELECT EXISTS (SELECT 1 FROM attachments WHERE id = ?1)", [id], |row| {
                row.get(0)
            })
            .map_err(db_err)?;
        if !found {
            return Err("attachment not found".to_string());
        }
        Ok(())
    }

    pub(super) fn image_attachment_exists(&self, id: &str) -> Result<()> {
        let found: bool = self
            .conn
            .query_row(
                "SELECT EXISTS (SELECT 1 FROM attachments WHERE id = ?1 AND kind = 'image')",
                [id],
                |row| row.get(0),
            )
            .map_err(db_err)?;
        if !found {
            return Err("image not found".to_string());
        }
        Ok(())
    }

    pub fn get_attachment(&self, id: &str, files_dir: &Path) -> Result<Attachment> {
        let row = self.find_attachment(id, files_dir)?;
        row.map(|row| row.attachment)
            .ok_or_else(|| "attachment not found".to_string())
    }

    pub fn save_attachment(
        &self,
        bytes: &[u8],
        name: &str,
        mime: &str,
        files_dir: &Path,
    ) -> Result<Attachment> {
        if bytes.len() > MAX_FILE_BYTES {
            return Err("this file is too big (max 200 MB)".to_string());
        }
        let id = files::sha256_hex(bytes);
        let name = files::clean_name(name);
        let ext = files::extension_of(&name);
        if self.find_attachment(&id, files_dir)?.is_none() {
            if self.is_inside_a_write() {
                self.mark_unsaved(files_dir, &id, &ext)?;
            }
            files::write_once(&files::stored_path(files_dir, &id, &ext), bytes)?;
        }
        self.in_one_write(|| self.record_attachment(&id, &name, &ext, mime, bytes, files_dir))
    }

    fn record_attachment(&self, id: &str, name: &str, ext: &str, mime: &str, bytes: &[u8], files_dir: &Path) -> Result<Attachment> {
        if let Some(row) = self.find_attachment(id, files_dir)? {
            files::write_once(&files::stored_path(files_dir, id, &row.ext), bytes)?;
            return Ok(row.attachment);
        }
        files::write_once(&files::stored_path(files_dir, id, ext), bytes)?;
        self.conn
            .execute(
                "INSERT INTO attachments (id, name, mime, size, kind, ext, created_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                params![
                    id,
                    name,
                    files::clean_mime(mime),
                    bytes.len() as i64,
                    files::kind_of(ext),
                    ext,
                    now_millis()
                ],
            )
            .map_err(db_err)?;
        self.get_attachment(id, files_dir)
    }
}
