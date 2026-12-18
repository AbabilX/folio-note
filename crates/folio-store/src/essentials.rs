use super::nodes::{NODE_COLUMNS, node_from_row};
use super::{Node, Result, Store, db_err};
use rusqlite::{OptionalExtension, params};

pub const MAX_ESSENTIALS: i64 = 12;

impl Store {
    pub fn list_essentials(&self) -> Result<Vec<Node>> {
        let sql = format!(
            "SELECT {NODE_COLUMNS} FROM nodes, (SELECT node_id, position AS pin_order FROM essentials) AS pins
             WHERE nodes.id = pins.node_id AND trashed_at IS NULL AND kind != 'folder'
             ORDER BY pin_order, id"
        );
        let mut statement = self.conn.prepare(&sql).map_err(db_err)?;
        let rows = statement.query_map([], node_from_row).map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }

    pub fn pin_essential(&self, node_id: i64) -> Result<()> {
        let transaction = self.write_transaction()?;
        if self.get_node(node_id)?.kind == "folder" {
            return Err("folders can't be pinned to Essentials".to_string());
        }
        if self.is_pinned(node_id)? {
            return Ok(());
        }
        if self.pinned_ids()?.len() as i64 >= MAX_ESSENTIALS {
            return Err(format!("Essentials is full ({MAX_ESSENTIALS})"));
        }
        self.conn
            .execute(
                "INSERT INTO essentials (node_id, position)
                 SELECT ?1, COALESCE(MAX(position) + 1, 0) FROM essentials",
                [node_id],
            )
            .map_err(db_err)?;
        transaction.commit().map_err(db_err)
    }

    pub fn clear_folder_pins(&self) -> Result<()> {
        self.conn
            .execute("DELETE FROM essentials WHERE node_id IN (SELECT id FROM nodes WHERE kind = 'folder')", [])
            .map_err(db_err)?;
        Ok(())
    }

    pub fn unpin_essential(&self, node_id: i64) -> Result<()> {
        self.conn.execute("DELETE FROM essentials WHERE node_id = ?1", [node_id]).map_err(db_err)?;
        Ok(())
    }

    pub fn move_essential(&self, node_id: i64, index: i64) -> Result<()> {
        let transaction = self.write_transaction()?;
        let mut ids = self.pinned_ids()?;
        let Some(from) = ids.iter().position(|id| *id == node_id) else {
            return Err("this item is not in Essentials".to_string());
        };
        ids.remove(from);
        let to = index.clamp(0, ids.len() as i64) as usize;
        ids.insert(to, node_id);
        for (position, id) in ids.iter().enumerate() {
            self.conn
                .execute("UPDATE essentials SET position = ?1 WHERE node_id = ?2", params![position as i64, id])
                .map_err(db_err)?;
        }
        transaction.commit().map_err(db_err)
    }

    pub(crate) fn unpin_subtree(&self, subtree_sql: &str, root_id: i64) -> Result<()> {
        let sql = format!("{subtree_sql} DELETE FROM essentials WHERE node_id IN (SELECT id FROM subtree)");
        self.conn.execute(&sql, [root_id]).map_err(db_err)?;
        Ok(())
    }

    fn is_pinned(&self, node_id: i64) -> Result<bool> {
        let found: Option<i64> = self
            .conn
            .query_row("SELECT 1 FROM essentials WHERE node_id = ?1", [node_id], |row| row.get(0))
            .optional()
            .map_err(db_err)?;
        Ok(found.is_some())
    }

    fn pinned_ids(&self) -> Result<Vec<i64>> {
        let mut statement = self
            .conn
            .prepare("SELECT node_id FROM essentials ORDER BY position, node_id")
            .map_err(db_err)?;
        let rows = statement.query_map([], |row| row.get(0)).map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }
}
