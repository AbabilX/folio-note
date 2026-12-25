use super::text_search::{BODY_WEIGHT, SNIPPET_WORDS, TITLE_WEIGHT};
use super::{Result, Store, db_err};
use rusqlite::{OptionalExtension, params};

const SCORED_SQL: &str = "
SELECT nodes.id, bm25(pages_fts, ?3, ?4) AS score
FROM pages_fts JOIN nodes ON nodes.id = pages_fts.rowid
WHERE pages_fts MATCH ?1 AND nodes.trashed_at IS NULL AND (?2 IS NULL OR nodes.space_id = ?2)
ORDER BY score, nodes.id";

const SNIPPET_SQL: &str = "
SELECT snippet(pages_fts, 1, char(1), char(2), '…', ?3) FROM pages_fts WHERE pages_fts MATCH ?1 AND rowid = ?2";

impl Store {
    pub(super) fn scored_pages(&self, expression: &str, space_id: Option<i64>) -> Result<Vec<(i64, f64)>> {
        let mut statement = self.conn.prepare_cached(SCORED_SQL).map_err(db_err)?;
        let values = params![expression, space_id, TITLE_WEIGHT, BODY_WEIGHT];
        let rows = statement.query_map(values, |row| Ok((row.get(0)?, row.get(1)?))).map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }

    pub(super) fn page_snippet(&self, expression: &str, page_id: i64) -> Result<Option<String>> {
        let mut statement = self.conn.prepare_cached(SNIPPET_SQL).map_err(db_err)?;
        let values = params![expression, page_id, SNIPPET_WORDS];
        statement.query_row(values, |row| row.get(0)).optional().map_err(db_err)
    }
}
