use super::{Node, Result, Store, db_err, now_millis, rules};
use rusqlite::params;
use std::collections::BTreeMap;

impl Store {
    pub(super) fn live_children(&self, parent_id: i64) -> Result<Vec<i64>> {
        let mut statement = self
            .conn
            .prepare("SELECT id FROM nodes WHERE parent_id = ?1 AND trashed_at IS NULL ORDER BY position, id")
            .map_err(db_err)?;
        let rows = statement.query_map([parent_id], |row| row.get(0)).map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<i64>>>().map_err(db_err)
    }

    fn copy_row(&self, source_id: i64, space_id: i64, parent_id: Option<i64>, title: &str, position: i64) -> Result<i64> {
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

    fn live_tree(&self, root_id: i64) -> Result<Vec<i64>> {
        let mut ids = vec![root_id];
        let mut next = 0;
        while next < ids.len() {
            ids.extend(self.live_children(ids[next])?);
            next += 1;
        }
        Ok(ids)
    }

    pub(super) fn copy_subtree(&self, source_id: i64, space_id: i64, parent_id: Option<i64>, title: &str, position: i64) -> Result<i64> {
        let source_ids = self.live_tree(source_id)?;
        let root_copy_id = self.copy_row(source_id, space_id, parent_id, title, position)?;
        let mut copies = BTreeMap::from([(source_id, root_copy_id)]);
        for child_id in &source_ids[1..] {
            let child = self.get_node(*child_id)?;
            let parent_copy_id = child.parent_id.and_then(|parent_id| copies.get(&parent_id).copied());
            let copy_id = self.copy_row(*child_id, space_id, parent_copy_id, &child.title, child.position)?;
            copies.insert(*child_id, copy_id);
        }
        self.copy_database_parts(&copies)?;
        Ok(root_copy_id)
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
        let copy_id = self.copy_subtree(id, source.space_id, source.parent_id, &title, source.position + 1)?;
        transaction.commit().map_err(db_err)?;
        self.get_node(copy_id)
    }
}
