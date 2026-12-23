use super::nodes::{NODE_COLUMNS, node_from_row};
use super::{Node, Result, Store, db_err, property_rules};
use rusqlite::params;
use serde::Serialize;

const MAX_FOUND_PAGES: i64 = 200;

#[derive(Debug, Clone, Serialize)]
pub struct TagCount {
    pub tag: String,
    pub count: i64,
}

#[derive(Debug, Clone, Default)]
pub struct PageFilter {
    pub tag: Option<String>,
    pub status: Option<String>,
    pub space_id: Option<i64>,
    pub limit: Option<i64>,
}

fn given(value: &Option<String>) -> Option<&str> {
    value.as_deref().filter(|text| !text.is_empty())
}

impl Store {
    fn check_space_filter(&self, space_id: Option<i64>) -> Result<()> {
        if let Some(space_id) = space_id {
            self.get_space(space_id)?;
        }
        Ok(())
    }

    pub fn list_tags(&self, space_id: Option<i64>) -> Result<Vec<TagCount>> {
        self.check_space_filter(space_id)?;
        let mut statement = self
            .conn
            .prepare(
                "SELECT page_tags.tag, COUNT(*) AS uses, MIN(page_tags.page_id)
                 FROM page_tags JOIN nodes ON nodes.id = page_tags.page_id
                 WHERE nodes.trashed_at IS NULL AND (?1 IS NULL OR nodes.space_id = ?1)
                 GROUP BY page_tags.tag_key
                 ORDER BY uses DESC, page_tags.tag_key",
            )
            .map_err(db_err)?;
        let rows = statement
            .query_map([space_id], |row| Ok(TagCount { tag: row.get(0)?, count: row.get(1)? }))
            .map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }

    pub fn find_pages(&self, filter: &PageFilter) -> Result<Vec<Node>> {
        self.check_space_filter(filter.space_id)?;
        let tag_key = given(&filter.tag).map(property_rules::tag).transpose()?.map(|tag| tag.key);
        let status = given(&filter.status).map(property_rules::status).transpose()?;
        let limit = filter.limit.unwrap_or(MAX_FOUND_PAGES).clamp(1, MAX_FOUND_PAGES);
        let sql = format!(
            "SELECT {NODE_COLUMNS} FROM nodes
             WHERE trashed_at IS NULL AND kind = 'page'
               AND (?1 IS NULL OR id IN (SELECT page_id FROM page_tags WHERE tag_key = ?1))
               AND (?2 IS NULL OR id IN (SELECT page_id FROM page_properties WHERE status = ?2))
               AND (?3 IS NULL OR space_id = ?3)
             ORDER BY updated_at DESC, id DESC LIMIT ?4"
        );
        let mut statement = self.conn.prepare(&sql).map_err(db_err)?;
        let rows = statement
            .query_map(params![tag_key, status, filter.space_id, limit], node_from_row)
            .map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }
}
