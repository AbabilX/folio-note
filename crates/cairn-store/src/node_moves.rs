use super::{Result, Store, db_err};
use rusqlite::params;

impl Store {
    fn is_inside(&self, node_id: i64, target_id: i64) -> Result<bool> {
        self.conn
            .query_row(
                "WITH RECURSIVE subtree(id) AS (
                    SELECT ?1
                    UNION ALL
                    SELECT nodes.id FROM nodes JOIN subtree ON nodes.parent_id = subtree.id
                 )
                 SELECT EXISTS (SELECT 1 FROM subtree WHERE id = ?2)",
                params![node_id, target_id],
                |row| row.get(0),
            )
            .map_err(db_err)
    }

    fn sibling_ids(&self, space_id: i64, parent_id: Option<i64>, skip_id: i64) -> Result<Vec<i64>> {
        let mut statement = self
            .conn
            .prepare(
                "SELECT id FROM nodes WHERE space_id = ?1 AND parent_id IS ?2 AND id != ?3 AND trashed_at IS NULL
                 ORDER BY position, id",
            )
            .map_err(db_err)?;
        let rows = statement
            .query_map(params![space_id, parent_id, skip_id], |row| row.get(0))
            .map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<i64>>>().map_err(db_err)
    }

    fn write_positions(&self, ids: &[i64]) -> Result<()> {
        for (position, id) in ids.iter().enumerate() {
            self.conn
                .execute(
                    "UPDATE nodes SET position = ?1 WHERE id = ?2",
                    params![position as i64, id],
                )
                .map_err(db_err)?;
        }
        Ok(())
    }

    pub fn move_node(&self, id: i64, parent_id: Option<i64>, index: i64) -> Result<()> {
        let node = self.get_node(id)?;
        self.check_parent(node.space_id, parent_id)?;
        if let Some(target_id) = parent_id
            && self.is_inside(id, target_id)?
        {
            return Err("an item cannot move inside itself".to_string());
        }
        self.check_room(parent_id, Some(id))?;

        let transaction = self.conn.unchecked_transaction().map_err(db_err)?;
        let mut new_siblings = self.sibling_ids(node.space_id, parent_id, id)?;
        let index = index.clamp(0, new_siblings.len() as i64) as usize;
        new_siblings.insert(index, id);
        self.conn
            .execute("UPDATE nodes SET parent_id = ?1 WHERE id = ?2", params![parent_id, id])
            .map_err(db_err)?;
        self.write_positions(&new_siblings)?;
        if node.parent_id != parent_id {
            let old_siblings = self.sibling_ids(node.space_id, node.parent_id, id)?;
            self.write_positions(&old_siblings)?;
        }
        transaction.commit().map_err(db_err)
    }
}
