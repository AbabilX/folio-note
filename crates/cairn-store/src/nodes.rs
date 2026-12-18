use super::{Result, Store, db_err, now_millis, rules};
use rusqlite::{OptionalExtension, Row, params};
use serde::Serialize;

#[derive(Debug, Clone, Serialize)]
pub struct Node {
    pub id: i64,
    pub space_id: i64,
    pub parent_id: Option<i64>,
    pub kind: String,
    pub title: String,
    pub icon: String,
    pub position: i64,
    pub attachment_id: Option<String>,
    pub updated_at: i64,
    pub favorite_at: Option<i64>,
    pub trashed_at: Option<i64>,
    pub locked: bool,
    pub layout: String,
}

pub(super) const NODE_COLUMNS: &str =
    "id, space_id, parent_id, kind, title, icon, position, attachment_id, updated_at, favorite_at, trashed_at, locked, layout";

pub(super) const NODE_COLUMN_COUNT: usize = 13;

pub(super) fn node_from_row(row: &Row) -> rusqlite::Result<Node> {
    Ok(Node {
        id: row.get(0)?,
        space_id: row.get(1)?,
        parent_id: row.get(2)?,
        kind: row.get(3)?,
        title: row.get(4)?,
        icon: row.get(5)?,
        position: row.get(6)?,
        attachment_id: row.get(7)?,
        updated_at: row.get(8)?,
        favorite_at: row.get(9)?,
        trashed_at: row.get(10)?,
        locked: row.get(11)?,
        layout: row.get(12)?,
    })
}

impl Store {
    pub fn list_nodes(&self, space_id: i64) -> Result<Vec<Node>> {
        let sql = format!(
            "SELECT {NODE_COLUMNS} FROM nodes WHERE space_id = ?1 AND trashed_at IS NULL ORDER BY position, id"
        );
        let mut statement = self.conn.prepare(&sql).map_err(db_err)?;
        let rows = statement.query_map([space_id], node_from_row).map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }

    pub fn get_node(&self, id: i64) -> Result<Node> {
        let node = self.get_node_even_trashed(id)?;
        if node.trashed_at.is_some() {
            return Err("item not found".to_string());
        }
        Ok(node)
    }

    pub(super) fn get_node_even_trashed(&self, id: i64) -> Result<Node> {
        let sql = format!("SELECT {NODE_COLUMNS} FROM nodes WHERE id = ?1");
        self.conn
            .prepare_cached(&sql)
            .map_err(db_err)?
            .query_row([id], node_from_row)
            .optional()
            .map_err(db_err)?
            .ok_or_else(|| "item not found".to_string())
    }

    pub(super) fn check_parent(&self, space_id: i64, parent_id: Option<i64>) -> Result<()> {
        let Some(parent_id) = parent_id else {
            return Ok(());
        };
        let parent = self
            .get_node(parent_id)
            .map_err(|_| "parent not found".to_string())?;
        if parent.space_id != space_id {
            return Err("parent is in another space".to_string());
        }
        if parent.kind == "file" {
            return Err("a file cannot hold other items".to_string());
        }
        Ok(())
    }

    fn check_attachment(&self, kind: &str, attachment_id: Option<&str>) -> Result<()> {
        match (kind, attachment_id) {
            ("file", Some(id)) => self.attachment_exists(id),
            ("file", None) => Err("a file needs an attachment".to_string()),
            (_, Some(_)) => Err("only a file can have an attachment".to_string()),
            (_, None) => Ok(()),
        }
    }

    pub(super) fn next_position(&self, space_id: i64, parent_id: Option<i64>) -> Result<i64> {
        self.conn
            .query_row(
                "SELECT COALESCE(MAX(position) + 1, 0) FROM nodes
                 WHERE space_id = ?1 AND parent_id IS ?2",
                params![space_id, parent_id],
                |row| row.get(0),
            )
            .map_err(db_err)
    }

    pub fn create_node(
        &self,
        space_id: i64,
        parent_id: Option<i64>,
        kind: &str,
        title: &str,
        attachment_id: Option<&str>,
    ) -> Result<Node> {
        let kind = rules::node_kind(kind)?;
        self.get_space(space_id)?;
        self.check_parent(space_id, parent_id)?;
        self.check_attachment(kind, attachment_id)?;
        self.check_room(parent_id, None)?;
        let position = self.next_position(space_id, parent_id)?;
        self.conn
            .execute(
                "INSERT INTO nodes (space_id, parent_id, kind, title, position, attachment_id, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                params![space_id, parent_id, kind, rules::title(title), position, attachment_id, now_millis()],
            )
            .map_err(db_err)?;
        self.get_node(self.conn.last_insert_rowid())
    }

    pub fn rename_node(&self, id: i64, title: &str, icon: &str) -> Result<Node> {
        self.check_unlocked(id)?;
        let icon = rules::node_icon(icon)?;
        if let Some(image_id) = rules::image_icon_id(&icon) {
            self.image_attachment_exists(image_id)?;
        }
        let changed = self
            .conn
            .execute(
                "UPDATE nodes SET title = ?1, icon = ?2, updated_at = ?3 WHERE id = ?4 AND trashed_at IS NULL",
                params![rules::title(title), icon, now_millis(), id],
            )
            .map_err(db_err)?;
        if changed == 0 {
            return Err("item not found".to_string());
        }
        self.get_node(id)
    }

    pub fn delete_node(&self, id: i64) -> Result<()> {
        let changed = self
            .conn
            .execute("DELETE FROM nodes WHERE id = ?1", [id])
            .map_err(db_err)?;
        if changed == 0 {
            return Err("item not found".to_string());
        }
        Ok(())
    }
}
