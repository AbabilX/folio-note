use super::{Node, Result, Store, db_err, now_millis, rules};
use rusqlite::params;

impl Store {
    pub(super) fn live_children(&self, parent_id: i64) -> Result<Vec<i64>> {
        let mut statement = self
            .conn
            .prepare("SELECT id FROM nodes WHERE parent_id = ?1 AND trashed_at IS NULL ORDER BY position, id")
            .map_err(db_err)?;
        let rows = statement.query_map([parent_id], |row| row.get(0)).map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<i64>>>().map_err(db_err)
    }

    pub(super) fn copy_row(&self, source_id: i64, space_id: i64, parent_id: Option<i64>, title: &str, position: i64) -> Result<i64> {
        self.conn
            .execute(
                "INSERT INTO nodes (space_id, parent_id, kind, title, icon, position, attachment_id, content, layout, updated_at)
                 SELECT ?6, ?1, kind, ?2, icon, ?3, attachment_id, content, layout, ?4 FROM nodes WHERE id = ?5",
                params![parent_id, title, position, now_millis(), source_id, space_id],
            )
            .map_err(db_err)?;
        let copy_id = self.conn.last_insert_rowid();
        self.copy_properties(source_id, copy_id)?;
        Ok(copy_id)
    }

    pub(super) fn copy_children(&self, source_id: i64, copy_id: i64, space_id: i64) -> Result<()> {
        for (position, child_id) in self.live_children(source_id)?.into_iter().enumerate() {
            let child = self.get_node(child_id)?;
            let child_copy = self.copy_row(child_id, space_id, Some(copy_id), &child.title, position as i64)?;
            self.copy_children(child_id, child_copy, space_id)?;
        }
        Ok(())
    }

    pub fn duplicate_node(&self, id: i64) -> Result<Node> {
        let transaction = self.write_transaction()?;
        let source = self.get_node(id)?;
        self.check_room(source.parent_id, Some(id))?;
        let title = rules::title(&format!("{} (copy)", source.title));
        self.conn
            .execute(
                "UPDATE nodes SET position = position + 1
                 WHERE space_id = ?1 AND parent_id IS ?2 AND position > ?3",
                params![source.space_id, source.parent_id, source.position],
            )
            .map_err(db_err)?;
        let copy_id = self.copy_row(id, source.space_id, source.parent_id, &title, source.position + 1)?;
        self.copy_children(id, copy_id, source.space_id)?;
        transaction.commit().map_err(db_err)?;
        self.get_node(copy_id)
    }
}
