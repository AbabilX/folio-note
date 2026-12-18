use super::{Node, Result, Store, db_err, rules};
use rusqlite::params;

impl Store {
    pub fn check_unlocked(&self, id: i64) -> Result<()> {
        if self.get_node(id)?.locked {
            return Err(rules::LOCKED_MESSAGE.to_string());
        }
        Ok(())
    }

    pub fn set_locked(&self, id: i64, locked: bool) -> Result<Node> {
        self.get_node(id)?;
        self.conn
            .execute("UPDATE nodes SET locked = ?1 WHERE id = ?2", params![locked, id])
            .map_err(db_err)?;
        self.get_node(id)
    }

    pub fn set_layout(&self, id: i64, layout: &str) -> Result<Node> {
        if layout.chars().count() > rules::MAX_LAYOUT_CHARS {
            return Err("this layout is too long".to_string());
        }
        self.get_node(id)?;
        self.conn
            .execute("UPDATE nodes SET layout = ?1 WHERE id = ?2", params![layout, id])
            .map_err(db_err)?;
        self.get_node(id)
    }
}
