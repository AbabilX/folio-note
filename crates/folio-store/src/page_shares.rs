use super::{Result, Store, db_err};
use rusqlite::{OptionalExtension, params};

/// The live link of a page, as this computer remembers it. Times are in
/// milliseconds since 1970.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PageShare {
    pub code: String,
    pub version: i64,
    /// How many days the link was given: 7 or 15.
    pub days: i64,
    pub updated_at: i64,
    pub expires_at: i64,
    /// The username that made it, because only that account can change it.
    pub owner: String,
}

impl Store {
    /// The link of a page, or None. A link that is over is forgotten here.
    pub fn page_share(&self, page_id: i64, now: i64) -> Result<Option<PageShare>> {
        self.conn.execute("DELETE FROM page_shares WHERE expires_at <= ?1", [now]).map_err(db_err)?;
        self.conn
            .query_row(
                "SELECT code, version, days, updated_at, expires_at, owner FROM page_shares WHERE page_id = ?1",
                [page_id],
                |row| Ok(PageShare { code: row.get(0)?, version: row.get(1)?, days: row.get(2)?, updated_at: row.get(3)?, expires_at: row.get(4)?, owner: row.get(5)? }),
            )
            .optional()
            .map_err(db_err)
    }

    pub fn save_page_share(&self, page_id: i64, share: &PageShare) -> Result<()> {
        self.get_node(page_id)?;
        self.conn
            .execute(
                "INSERT OR REPLACE INTO page_shares (page_id, code, version, days, updated_at, expires_at, owner)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                params![page_id, share.code, share.version, share.days, share.updated_at, share.expires_at, share.owner],
            )
            .map_err(db_err)?;
        Ok(())
    }

    pub fn forget_page_share(&self, page_id: i64) -> Result<()> {
        self.conn.execute("DELETE FROM page_shares WHERE page_id = ?1", [page_id]).map_err(db_err)?;
        Ok(())
    }
}
