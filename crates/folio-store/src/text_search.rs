use super::match_query::{last_word_exact, match_expression};
use super::{Result, Store, db_err};
use rusqlite::params;
use serde::Serialize;

const MAX_LIMIT: i64 = 200;
pub(super) const TITLE_WEIGHT: f64 = 10.0;
pub(super) const BODY_WEIGHT: f64 = 1.0;
pub(super) const SNIPPET_WORDS: i64 = 16;

#[derive(Debug, Clone, Serialize)]
pub struct TextMatch {
    pub node_id: i64,
    pub title: String,
    pub space_id: i64,
    pub snippet: String,
    pub rank: f64,
}

const SEARCH_SQL: &str = "
SELECT nodes.id, nodes.title, nodes.space_id,
       snippet(pages_fts, 1, char(1), char(2), '…', ?5),
       bm25(pages_fts, ?6, ?7) AS score
FROM pages_fts JOIN nodes ON nodes.id = pages_fts.rowid
WHERE pages_fts MATCH ?1 AND nodes.trashed_at IS NULL AND (?2 IS NULL OR nodes.space_id = ?2)
ORDER BY nodes.id IN (SELECT rowid FROM pages_fts WHERE pages_fts MATCH ?8) DESC,
         nodes.id IN (SELECT rowid FROM pages_fts WHERE pages_fts MATCH ?9) DESC,
         score, nodes.id
LIMIT ?3 OFFSET ?4";

impl Store {
    pub fn search_text(&self, query: &str, space_id: Option<i64>, limit: i64, offset: i64) -> Result<Vec<TextMatch>> {
        let (Some(expression), Some(exact)) = (match_expression(query), last_word_exact(query)) else {
            return Ok(Vec::new());
        };
        self.catch_up_search_index()?;
        let mut statement = self.conn.prepare_cached(SEARCH_SQL).map_err(db_err)?;
        let limit = limit.clamp(1, MAX_LIMIT);
        let offset = offset.max(0);
        let values = params![
            expression,
            space_id,
            limit,
            offset,
            SNIPPET_WORDS,
            TITLE_WEIGHT,
            BODY_WEIGHT,
            exact.number_anywhere,
            exact.in_title
        ];
        let rows = statement
            .query_map(values, |row| {
                Ok(TextMatch {
                    node_id: row.get(0)?,
                    title: row.get(1)?,
                    space_id: row.get(2)?,
                    snippet: row.get(3)?,
                    rank: row.get(4)?,
                })
            })
            .map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }
}
