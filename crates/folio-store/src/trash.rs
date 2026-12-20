use super::nodes::{NODE_COLUMNS, node_from_row};
use super::{Node, Result, Store, db_err, now_millis};
use rusqlite::params;

const SUBTREE: &str = "WITH RECURSIVE subtree(id) AS (
    SELECT ?1
    UNION ALL
    SELECT nodes.id FROM nodes JOIN subtree ON nodes.parent_id = subtree.id
)";

impl Store {
    fn unique_trash_time(&self) -> Result<i64> {
        self.conn
            .query_row(
                "SELECT MAX(COALESCE(MAX(trashed_at) + 1, 0), ?1) FROM nodes",
                [now_millis()],
                |row| row.get(0),
            )
            .map_err(db_err)
    }

    pub fn trash_node(&self, id: i64) -> Result<()> {
        self.get_node(id)?;
        let transaction = self.write_transaction()?;
        let trashed_at = self.unique_trash_time()?;
        self.unpin_subtree(SUBTREE, id)?;
        let sql = format!(
            "{SUBTREE} UPDATE nodes SET trashed_at = ?2
             WHERE id IN (SELECT id FROM subtree) AND trashed_at IS NULL"
        );
        self.conn.execute(&sql, params![id, trashed_at]).map_err(db_err)?;
        transaction.commit().map_err(db_err)
    }

    pub fn list_trash(&self, space_id: i64) -> Result<Vec<Node>> {
        let sql = format!(
            "SELECT {NODE_COLUMNS} FROM nodes AS item
             WHERE space_id = ?1 AND trashed_at IS NOT NULL
               AND NOT EXISTS (
                   SELECT 1 FROM nodes AS parent
                   WHERE parent.id = item.parent_id AND parent.trashed_at = item.trashed_at
               )
             ORDER BY trashed_at DESC, id"
        );
        let mut statement = self.conn.prepare(&sql).map_err(db_err)?;
        let rows = statement.query_map([space_id], node_from_row).map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }

    fn can_go_back(&self, parent_id: Option<i64>, id: i64, trashed_at: i64) -> bool {
        let alive = parent_id.is_some_and(|parent_id| self.get_node(parent_id).is_ok());
        alive && self.trashed_subtree_fits_under(parent_id, id, trashed_at).unwrap_or(false)
    }

    fn restore_position(&self, node: &Node, parent_id: Option<i64>) -> Result<i64> {
        if parent_id != node.parent_id {
            return self.next_position(node.space_id, parent_id);
        }
        self.conn
            .execute(
                "UPDATE nodes SET position = position + 1
                 WHERE space_id = ?1 AND parent_id IS ?2 AND trashed_at IS NULL AND position >= ?3",
                params![node.space_id, parent_id, node.position],
            )
            .map_err(db_err)?;
        Ok(node.position)
    }

    pub fn restore_node(&self, id: i64) -> Result<Node> {
        let transaction = self.write_transaction()?;
        let node = self.get_node_even_trashed(id)?;
        let Some(trashed_at) = node.trashed_at else {
            return Err("this item is not in the trash".to_string());
        };
        let parent_id = if self.can_go_back(node.parent_id, id, trashed_at) { node.parent_id } else { None };
        let position = self.restore_position(&node, parent_id)?;
        let sql = format!(
            "{SUBTREE} UPDATE nodes SET trashed_at = NULL
             WHERE id IN (SELECT id FROM subtree) AND trashed_at = ?2"
        );
        self.conn.execute(&sql, params![id, trashed_at]).map_err(db_err)?;
        self.conn
            .execute(
                "UPDATE nodes SET parent_id = ?1, position = ?2 WHERE id = ?3",
                params![parent_id, position, id],
            )
            .map_err(db_err)?;
        transaction.commit().map_err(db_err)?;
        self.get_node(id)
    }

    pub fn purge_trash(&self, trashed_before: i64) -> Result<usize> {
        self.conn
            .execute(
                "DELETE FROM nodes WHERE trashed_at IS NOT NULL AND trashed_at < ?1",
                [trashed_before],
            )
            .map_err(db_err)
    }
}
