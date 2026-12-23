//! "Show the user my output": an outside AI (folio-mcp) queues a preview here,
//! the running app takes it (once) and pops it up in its own window.
use super::{Node, Result, Store, db_err};
use folio_markdown::markdown_to_doc;
use rusqlite::params;
use serde::Serialize;

pub const MAX_PREVIEW_TITLE_CHARS: usize = 200;
pub const MAX_PREVIEW_MARKDOWN_BYTES: usize = 1_000_000;
pub const MAX_PENDING_PREVIEWS: usize = 5;
pub const PREVIEW_MAX_AGE_MS: i64 = 10 * 60 * 1000;
const DEFAULT_TITLE: &str = "Preview";

#[derive(Debug, Clone, Serialize)]
pub struct PreviewRequest {
    pub id: i64,
    pub title: String,
    pub markdown: String,
    pub created_at: i64,
}

fn clean_title(wanted: &str) -> String {
    let title: String = wanted.trim().chars().take(MAX_PREVIEW_TITLE_CHARS).collect();
    if title.is_empty() { DEFAULT_TITLE.to_string() } else { title }
}

fn check_markdown(markdown: &str) -> Result<()> {
    if markdown.trim().is_empty() {
        return Err("markdown is empty: there is nothing to show".to_string());
    }
    if markdown.len() > MAX_PREVIEW_MARKDOWN_BYTES {
        return Err(format!("markdown is too large to preview (limit {MAX_PREVIEW_MARKDOWN_BYTES} bytes)"));
    }
    Ok(())
}

/// The page body (TipTap doc JSON) for preview markdown. Attachment links never
/// resolve, so a preview cannot point at the user's own files.
pub fn preview_doc(markdown: &str) -> String {
    markdown_to_doc(markdown, &|_| None).to_string()
}

impl Store {
    fn drop_old_previews(&self, now: i64) -> Result<()> {
        self.conn
            .execute("DELETE FROM preview_requests WHERE created_at < ?1", [now - PREVIEW_MAX_AGE_MS])
            .map_err(db_err)?;
        Ok(())
    }

    pub fn add_preview_request(&self, title: &str, markdown: &str, now: i64) -> Result<i64> {
        check_markdown(markdown)?;
        let transaction = self.write_transaction()?;
        self.drop_old_previews(now)?;
        let pending: i64 = self
            .conn
            .query_row("SELECT COUNT(*) FROM preview_requests", [], |row| row.get(0))
            .map_err(db_err)?;
        if pending as usize >= MAX_PENDING_PREVIEWS {
            return Err(format!("too many previews open ({MAX_PENDING_PREVIEWS} are waiting); try again once the user has looked at them"));
        }
        self.conn
            .execute(
                "INSERT INTO preview_requests (title, markdown, created_at) VALUES (?1, ?2, ?3)",
                params![clean_title(title), markdown, now],
            )
            .map_err(db_err)?;
        let id = self.conn.last_insert_rowid();
        transaction.commit().map_err(db_err)?;
        Ok(id)
    }

    /// Takes every waiting preview, oldest first, and removes them so each opens once.
    pub fn take_preview_requests(&self, now: i64) -> Result<Vec<PreviewRequest>> {
        let transaction = self.write_transaction()?;
        self.drop_old_previews(now)?;
        let mut statement = self
            .conn
            .prepare("SELECT id, title, markdown, created_at FROM preview_requests ORDER BY id")
            .map_err(db_err)?;
        let rows = statement
            .query_map([], |row| {
                Ok(PreviewRequest { id: row.get(0)?, title: row.get(1)?, markdown: row.get(2)?, created_at: row.get(3)? })
            })
            .map_err(db_err)?
            .collect::<std::result::Result<Vec<_>, _>>()
            .map_err(db_err)?;
        drop(statement);
        self.conn.execute("DELETE FROM preview_requests", []).map_err(db_err)?;
        transaction.commit().map_err(db_err)?;
        Ok(rows)
    }

    pub fn save_preview_as_page(&self, space_id: i64, title: &str, markdown: &str) -> Result<Node> {
        let transaction = self.write_transaction()?;
        let page = self.create_node(space_id, None, "page", &clean_title(title), None)?;
        self.save_page(page.id, &preview_doc(markdown))?;
        transaction.commit().map_err(db_err)?;
        self.get_node(page.id)
    }

    /// Cheap read-only check, so the app's watcher only writes when there is work.
    pub fn has_preview_requests(&self) -> Result<bool> {
        self.conn.query_row("SELECT EXISTS(SELECT 1 FROM preview_requests)", [], |row| row.get(0)).map_err(db_err)
    }

    /// SQLite's data_version: changes whenever another connection commits.
    pub fn data_version(&self) -> Result<i64> {
        self.conn.query_row("PRAGMA data_version", [], |row| row.get(0)).map_err(db_err)
    }
}
