use super::nodes::{NODE_COLUMNS, node_from_row};
use super::{Node, Result, Store, db_err};

impl Store {
    pub fn recent_nodes(&self, space_id: Option<i64>, since_millis: i64, limit: i64) -> Result<Vec<Node>> {
        let sql = format!(
            "SELECT {NODE_COLUMNS} FROM nodes
             WHERE trashed_at IS NULL AND kind IN ('page', 'file') AND updated_at >= ?1 AND (?2 IS NULL OR space_id = ?2)
             ORDER BY updated_at DESC, id DESC LIMIT ?3"
        );
        let mut statement = self.conn.prepare(&sql).map_err(db_err)?;
        let rows = statement
            .query_map(rusqlite::params![since_millis, space_id, limit.max(0)], node_from_row)
            .map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }
}
