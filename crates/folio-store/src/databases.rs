use super::{Node, Result, Store, db_err, now_millis};
use rusqlite::params;

const FIRST_VIEW_NAME: &str = "Table";

impl Store {
    pub fn list_databases(&self) -> Result<Vec<i64>> {
        let sql = "SELECT page_id FROM databases JOIN nodes ON nodes.id = page_id WHERE trashed_at IS NULL ORDER BY page_id";
        let mut statement = self.conn.prepare_cached(sql).map_err(db_err)?;
        let rows = statement.query_map([], |row| row.get(0)).map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }

    pub(super) fn is_database(&self, id: i64) -> Result<bool> {
        self.conn
            .prepare_cached("SELECT 1 FROM databases WHERE page_id = ?1")
            .map_err(db_err)?
            .exists([id])
            .map_err(db_err)
    }

    pub(super) fn live_database(&self, id: i64) -> Result<Node> {
        let node = self.get_node(id)?;
        if !self.is_database(id)? {
            return Err("this page is not a database".to_string());
        }
        Ok(node)
    }

    pub(super) fn check_database_can_change(&self, id: i64) -> Result<()> {
        self.live_database(id)?;
        self.check_unlocked(id)
    }

    pub(super) fn mark_edited(&self, id: i64) -> Result<()> {
        self.conn
            .execute("UPDATE nodes SET updated_at = ?1 WHERE id = ?2", params![now_millis(), id])
            .map_err(db_err)?;
        Ok(())
    }

    pub(super) fn insert_database(&self, page_id: i64) -> Result<()> {
        self.conn.execute("INSERT INTO databases (page_id) VALUES (?1)", [page_id]).map_err(db_err)?;
        Ok(())
    }

    pub(super) fn insert_first_view(&self, database_id: i64) -> Result<()> {
        self.insert_view(database_id, "table", FIRST_VIEW_NAME, "{}", 0)?;
        Ok(())
    }

    pub fn create_database(&self, space_id: i64, parent_id: Option<i64>, title: &str) -> Result<Node> {
        let transaction = self.write_transaction()?;
        let node = self.create_node(space_id, parent_id, "page", title, None)?;
        self.insert_database(node.id)?;
        self.insert_first_view(node.id)?;
        transaction.commit().map_err(db_err)?;
        Ok(node)
    }

    pub fn make_database(&self, page_id: i64) -> Result<Node> {
        let transaction = self.write_transaction()?;
        let node = self.get_node(page_id)?;
        if node.kind != "page" {
            return Err("only a page can be a database".to_string());
        }
        if self.is_database(page_id)? {
            return Ok(node);
        }
        self.check_unlocked(page_id)?;
        self.insert_database(page_id)?;
        self.insert_first_view(page_id)?;
        self.mark_edited(page_id)?;
        transaction.commit().map_err(db_err)?;
        self.get_node(page_id)
    }

    pub(super) fn write_order(&self, table: &str, ids: &[i64]) -> Result<()> {
        let sql = format!("UPDATE {table} SET position = ?1 WHERE id = ?2");
        let mut statement = self.conn.prepare_cached(&sql).map_err(db_err)?;
        for (position, id) in ids.iter().enumerate() {
            statement.execute(params![position as i64, id]).map_err(db_err)?;
        }
        Ok(())
    }
}

pub(super) fn moved(ids: &[i64], id: i64, index: i64) -> Vec<i64> {
    let mut order: Vec<i64> = ids.iter().copied().filter(|other| *other != id).collect();
    let index = index.clamp(0, order.len() as i64) as usize;
    order.insert(index, id);
    order
}
