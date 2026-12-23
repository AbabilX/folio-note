use super::{Result, Store, db_err, rules};
use rusqlite::{Row, params};
use serde::Serialize;

#[derive(Debug, Clone, Serialize)]
pub struct Space {
    pub id: i64,
    pub name: String,
    pub icon: String,
    pub position: i64,
    pub theme: String,
}

fn space_from_row(row: &Row) -> rusqlite::Result<Space> {
    Ok(Space {
        id: row.get(0)?,
        name: row.get(1)?,
        icon: row.get(2)?,
        position: row.get(3)?,
        theme: row.get(4)?,
    })
}

impl Store {
    pub(super) fn seed_spaces(&self) -> Result<()> {
        if self.count_spaces()? > 0 {
            return Ok(());
        }
        self.conn.execute_batch("BEGIN IMMEDIATE").map_err(db_err)?;
        let seeded = self.seed_when_empty();
        let finish = if seeded.is_ok() { "COMMIT" } else { "ROLLBACK" };
        self.conn.execute_batch(finish).map_err(db_err)?;
        seeded
    }

    fn seed_when_empty(&self) -> Result<()> {
        if self.count_spaces()? == 0 {
            self.create_space("Home", "🏠")?;
        }
        Ok(())
    }

    fn count_spaces(&self) -> Result<i64> {
        self.conn
            .query_row("SELECT COUNT(*) FROM spaces", [], |row| row.get(0))
            .map_err(db_err)
    }

    pub fn list_spaces(&self) -> Result<Vec<Space>> {
        let mut statement = self
            .conn
            .prepare("SELECT id, name, icon, position, theme FROM spaces ORDER BY position, id")
            .map_err(db_err)?;
        let rows = statement.query_map([], space_from_row).map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }

    pub fn get_space(&self, id: i64) -> Result<Space> {
        self.conn
            .query_row(
                "SELECT id, name, icon, position, theme FROM spaces WHERE id = ?1",
                [id],
                space_from_row,
            )
            .map_err(|_| "space not found".to_string())
    }

    pub fn create_space(&self, name: &str, icon: &str) -> Result<Space> {
        let name = rules::text(name, 40, "space name")?;
        let icon = rules::icon(icon);
        let next_position: i64 = self
            .conn
            .query_row("SELECT COALESCE(MAX(position) + 1, 0) FROM spaces", [], |row| row.get(0))
            .map_err(db_err)?;
        self.conn
            .execute(
                "INSERT INTO spaces (name, icon, position) VALUES (?1, ?2, ?3)",
                params![name, icon, next_position],
            )
            .map_err(db_err)?;
        self.get_space(self.conn.last_insert_rowid())
    }

    pub fn update_space(&self, id: i64, name: &str, icon: &str) -> Result<Space> {
        let name = rules::text(name, 40, "space name")?;
        let icon = rules::icon(icon);
        let changed = self
            .conn
            .execute(
                "UPDATE spaces SET name = ?1, icon = ?2 WHERE id = ?3",
                params![name, icon, id],
            )
            .map_err(db_err)?;
        if changed == 0 {
            return Err("space not found".to_string());
        }
        self.get_space(id)
    }

    pub fn move_space(&self, id: i64, index: i64) -> Result<()> {
        let transaction = self.write_transaction()?;
        self.get_space(id)?;
        let mut ids: Vec<i64> = self.list_spaces()?.into_iter().map(|space| space.id).collect();
        ids.retain(|other| *other != id);
        ids.insert(index.clamp(0, ids.len() as i64) as usize, id);
        for (position, space_id) in ids.iter().enumerate() {
            self.conn
                .execute(
                    "UPDATE spaces SET position = ?1 WHERE id = ?2",
                    params![position as i64, space_id],
                )
                .map_err(db_err)?;
        }
        transaction.commit().map_err(db_err)
    }

    pub fn delete_space(&self, id: i64) -> Result<()> {
        self.get_space(id)?;
        if self.count_spaces()? <= 1 {
            return Err("the last space cannot be deleted".to_string());
        }
        self.conn
            .execute("DELETE FROM spaces WHERE id = ?1", [id])
            .map_err(db_err)?;
        Ok(())
    }
}
