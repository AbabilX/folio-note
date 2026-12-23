use super::database_body::summarise;
use super::database_fields::DatabaseField;
use super::database_values::RowValues;
use super::database_views::DatabaseViewInfo;
use super::nodes::{NODE_COLUMN_COUNT, NODE_COLUMNS, node_from_row};
use super::{Node, PageProperties, Result, Store, db_err};
use rusqlite::Row;
use serde::Serialize;
use std::collections::HashMap;

const LIVE_ROWS: &str = "SELECT id FROM nodes WHERE parent_id = ?1 AND kind = 'page' AND trashed_at IS NULL";

#[derive(Debug, Clone, Serialize)]
pub struct DatabaseRow {
    pub node: Node,
    pub values: RowValues,
    pub preview: String,
    pub image: Option<String>,
    #[serde(flatten)]
    pub properties: PageProperties,
}

#[derive(Debug, Clone, Serialize)]
pub struct DatabaseSnapshot {
    pub node: Node,
    pub fields: Vec<DatabaseField>,
    pub views: Vec<DatabaseViewInfo>,
    pub rows: Vec<DatabaseRow>,
}

#[derive(Debug, Clone, Serialize)]
pub struct RowFields {
    pub database: Node,
    pub fields: Vec<DatabaseField>,
    pub values: RowValues,
}

fn row_without_tags_and_values(row: &Row) -> rusqlite::Result<DatabaseRow> {
    let body = summarise(row.get_ref(NODE_COLUMN_COUNT)?.as_str().unwrap_or_default());
    let properties = PageProperties {
        tags: Vec::new(),
        status: row.get::<_, Option<String>>(NODE_COLUMN_COUNT + 1)?.unwrap_or_default(),
        date: row.get(NODE_COLUMN_COUNT + 2)?,
        url: row.get(NODE_COLUMN_COUNT + 3)?,
    };
    Ok(DatabaseRow { node: node_from_row(row)?, values: RowValues::new(), preview: body.preview, image: body.image, properties })
}

impl Store {
    fn bare_rows(&self, database_id: i64) -> Result<Vec<DatabaseRow>> {
        let sql = format!(
            "SELECT {NODE_COLUMNS}, content, status, date, url
             FROM nodes LEFT JOIN page_properties ON page_id = id
             WHERE parent_id = ?1 AND kind = 'page' AND trashed_at IS NULL ORDER BY position, id"
        );
        let mut statement = self.conn.prepare_cached(&sql).map_err(db_err)?;
        let rows = statement.query_map([database_id], row_without_tags_and_values).map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }

    fn tags_by_row(&self, database_id: i64) -> Result<HashMap<i64, Vec<String>>> {
        let sql = format!("SELECT page_id, tag FROM page_tags WHERE page_id IN ({LIVE_ROWS}) ORDER BY page_id, position");
        let mut statement = self.conn.prepare_cached(&sql).map_err(db_err)?;
        let mut rows = statement.query([database_id]).map_err(db_err)?;
        let mut tags: HashMap<i64, Vec<String>> = HashMap::new();
        while let Some(row) = rows.next().map_err(db_err)? {
            let page_id = row.get(0).map_err(db_err)?;
            tags.entry(page_id).or_default().push(row.get(1).map_err(db_err)?);
        }
        Ok(tags)
    }

    fn values_by_row(&self, database_id: i64) -> Result<HashMap<i64, RowValues>> {
        let sql = format!(
            "SELECT page_id, field_id, value FROM database_values
             WHERE page_id IN ({LIVE_ROWS}) AND field_id IN (SELECT id FROM database_fields WHERE database_id = ?1)"
        );
        let mut statement = self.conn.prepare_cached(&sql).map_err(db_err)?;
        let mut rows = statement.query([database_id]).map_err(db_err)?;
        let mut values: HashMap<i64, RowValues> = HashMap::new();
        while let Some(row) = rows.next().map_err(db_err)? {
            let page_id = row.get(0).map_err(db_err)?;
            values.entry(page_id).or_default().insert(row.get(1).map_err(db_err)?, row.get(2).map_err(db_err)?);
        }
        Ok(values)
    }

    pub fn get_database(&self, page_id: i64) -> Result<DatabaseSnapshot> {
        let node = self.live_database(page_id)?;
        let fields = self.database_fields(page_id)?;
        let views = self.database_views(page_id)?;
        let mut rows = self.bare_rows(page_id)?;
        let mut tags = self.tags_by_row(page_id)?;
        let mut values = self.values_by_row(page_id)?;
        for row in &mut rows {
            row.properties.tags = tags.remove(&row.node.id).unwrap_or_default();
            row.values = values.remove(&row.node.id).unwrap_or_default();
        }
        Ok(DatabaseSnapshot { node, fields, views, rows })
    }

    pub fn get_row_fields(&self, page_id: i64) -> Result<Option<RowFields>> {
        let page = self.get_node(page_id)?;
        let Some(database_id) = page.parent_id else {
            return Ok(None);
        };
        if page.kind != "page" || !self.is_database(database_id)? {
            return Ok(None);
        }
        Ok(Some(RowFields {
            database: self.live_database(database_id)?,
            fields: self.database_fields(database_id)?,
            values: self.values_of_page(page_id, database_id)?,
        }))
    }
}
