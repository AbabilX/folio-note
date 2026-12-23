use super::{Result, Store, db_err, now_millis};
use rusqlite::params;
use serde::Serialize;

const MAX_PAGE_BYTES: usize = 5 * 1024 * 1024;

#[derive(Debug, Clone, Serialize)]
pub struct Page {
    pub id: i64,
    pub title: String,
    pub content: String,
}

impl Store {
    fn require_page(&self, id: i64) -> Result<()> {
        let node = self.get_node(id)?;
        if node.kind != "page" {
            return Err("this item is not a page".to_string());
        }
        Ok(())
    }

    pub fn get_page(&self, id: i64) -> Result<Page> {
        self.require_page(id)?;
        self.conn
            .prepare_cached("SELECT id, title, content FROM nodes WHERE id = ?1")
            .map_err(db_err)?
            .query_row(
                [id],
                |row| {
                    Ok(Page {
                        id: row.get(0)?,
                        title: row.get(1)?,
                        content: row.get(2)?,
                    })
                },
            )
            .map_err(db_err)
    }

    pub fn save_page(&self, id: i64, content: &str) -> Result<()> {
        self.write_page_body(id, content)?;
        self.record_version_if_due(id)
    }

    pub fn save_page_if_unchanged(&self, id: i64, expected: &str, content: &str) -> Result<Option<String>> {
        let transaction = self.write_transaction()?;
        let stored = self.get_page(id)?.content;
        if stored != expected {
            return Ok(Some(stored));
        }
        self.save_page(id, content)?;
        transaction.commit().map_err(db_err)?;
        Ok(None)
    }

    pub fn save_page_over(&self, id: i64, content: &str) -> Result<()> {
        let transaction = self.write_transaction()?;
        self.check_unlocked(id)?;
        self.record_version(id, "you")?;
        self.save_page(id, content)?;
        transaction.commit().map_err(db_err)
    }

    pub fn save_page_by_agent(&self, id: i64, content: &str) -> Result<()> {
        self.check_unlocked(id)?;
        self.record_version(id, "you")?;
        self.write_page_body(id, content)?;
        self.record_version(id, "agent")
    }

    pub(super) fn write_page_body(&self, id: i64, content: &str) -> Result<()> {
        if content.len() > MAX_PAGE_BYTES {
            return Err("this page is too big (max 5 MB)".to_string());
        }
        self.require_page(id)?;
        self.check_unlocked(id)?;
        self.conn
            .execute(
                "UPDATE nodes SET content = ?1, updated_at = ?2 WHERE id = ?3",
                params![content, now_millis(), id],
            )
            .map_err(db_err)?;
        Ok(())
    }
}
