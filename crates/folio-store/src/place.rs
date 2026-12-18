use super::{Result, Store, db_err, rules};

pub struct NodePlace {
    pub path: Vec<String>,
    pub depth: i64,
    pub max_depth: i64,
    pub children: i64,
}

impl Store {
    pub fn node_place(&self, id: i64) -> Result<NodePlace> {
        let mut statement = self
            .conn
            .prepare(
                "WITH RECURSIVE ancestors(id, parent_id, title, level) AS (
                    SELECT id, parent_id, title, 0 FROM nodes WHERE id = ?1
                    UNION ALL
                    SELECT nodes.id, nodes.parent_id, nodes.title, ancestors.level + 1
                    FROM nodes JOIN ancestors ON nodes.id = ancestors.parent_id
                    WHERE ancestors.level < 64
                 )
                 SELECT title FROM ancestors ORDER BY level DESC",
            )
            .map_err(db_err)?;
        let path = statement
            .query_map([id], |row| row.get::<_, String>(0))
            .map_err(db_err)?
            .collect::<rusqlite::Result<Vec<_>>>()
            .map_err(db_err)?;
        if path.is_empty() {
            return Err(format!("no item with id {id}"));
        }
        let children = self
            .conn
            .query_row("SELECT COUNT(*) FROM nodes WHERE parent_id = ?1 AND trashed_at IS NULL", [id], |row| row.get(0))
            .map_err(db_err)?;
        Ok(NodePlace { depth: path.len() as i64, path, max_depth: rules::MAX_DEPTH, children })
    }
}
