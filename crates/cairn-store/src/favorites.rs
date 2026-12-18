use super::{Node, Result, Store, db_err, now_millis};
use rusqlite::params;

impl Store {
    pub fn set_favorite(&self, id: i64, favorite: bool) -> Result<Node> {
        self.get_node(id)?;
        let sql = if favorite {
            "UPDATE nodes SET favorite_at = COALESCE(favorite_at, ?1) WHERE id = ?2"
        } else {
            "UPDATE nodes SET favorite_at = NULL WHERE id = ?2 AND ?1 IS NOT NULL"
        };
        self.conn.execute(sql, params![now_millis(), id]).map_err(db_err)?;
        self.get_node(id)
    }
}
