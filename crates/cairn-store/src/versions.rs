use super::{Page, Result, Store, db_err, now_millis};
use rusqlite::{OptionalExtension, params};
use serde::Serialize;

const KEEP_VERSIONS: i64 = 100;
const VERSION_GAP_MILLIS: i64 = 10 * 60 * 1000;

#[derive(Debug, Clone, Serialize)]
pub struct PageVersion {
    pub id: i64,
    pub page_id: i64,
    pub title: String,
    pub source: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize)]
pub struct PageVersionBody {
    pub id: i64,
    pub page_id: i64,
    pub title: String,
    pub content: String,
}

impl Store {
    fn latest_version(&self, page_id: i64) -> Result<Option<(String, String, i64)>> {
        self.conn
            .query_row(
                "SELECT title, content, created_at FROM page_versions
                 WHERE page_id = ?1 ORDER BY created_at DESC, id DESC LIMIT 1",
                [page_id],
                |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)),
            )
            .optional()
            .map_err(db_err)
    }

    fn keep_newest_versions(&self, page_id: i64) -> Result<()> {
        self.conn
            .execute(
                "DELETE FROM page_versions WHERE page_id = ?1 AND id NOT IN (
                    SELECT id FROM page_versions WHERE page_id = ?1
                    ORDER BY created_at DESC, id DESC LIMIT ?2
                 )",
                params![page_id, KEEP_VERSIONS],
            )
            .map_err(db_err)?;
        Ok(())
    }

    pub(super) fn record_version(&self, page_id: i64, source: &str) -> Result<()> {
        let page = self.get_page(page_id)?;
        let latest = self.latest_version(page_id)?;
        let unchanged = latest.is_some_and(|(title, content, _)| title == page.title && content == page.content);
        if page.content.is_empty() || unchanged {
            return Ok(());
        }
        self.conn
            .execute(
                "INSERT INTO page_versions (page_id, title, content, source, created_at)
                 VALUES (?1, ?2, ?3, ?4, ?5)",
                params![page_id, page.title, page.content, source, now_millis()],
            )
            .map_err(db_err)?;
        self.keep_newest_versions(page_id)
    }

    pub(super) fn record_version_if_due(&self, page_id: i64) -> Result<()> {
        let due = match self.latest_version(page_id)? {
            Some((_, _, created_at)) => now_millis() - created_at >= VERSION_GAP_MILLIS,
            None => true,
        };
        if due { self.record_version(page_id, "you") } else { Ok(()) }
    }

    pub fn list_versions(&self, page_id: i64) -> Result<Vec<PageVersion>> {
        let mut statement = self
            .conn
            .prepare(
                "SELECT id, page_id, title, source, created_at FROM page_versions
                 WHERE page_id = ?1 ORDER BY created_at DESC, id DESC",
            )
            .map_err(db_err)?;
        let rows = statement
            .query_map([page_id], |row| {
                Ok(PageVersion { id: row.get(0)?, page_id: row.get(1)?, title: row.get(2)?, source: row.get(3)?, created_at: row.get(4)? })
            })
            .map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }

    pub fn get_version(&self, id: i64) -> Result<PageVersionBody> {
        self.conn
            .query_row(
                "SELECT id, page_id, title, content FROM page_versions WHERE id = ?1",
                [id],
                |row| Ok(PageVersionBody { id: row.get(0)?, page_id: row.get(1)?, title: row.get(2)?, content: row.get(3)? }),
            )
            .optional()
            .map_err(db_err)?
            .ok_or_else(|| "version not found".to_string())
    }

    pub fn restore_version(&self, id: i64) -> Result<Page> {
        let version = self.get_version(id)?;
        self.check_unlocked(version.page_id)?;
        self.record_version(version.page_id, "you")?;
        self.write_page_body(version.page_id, &version.content)?;
        self.get_page(version.page_id)
    }
}
