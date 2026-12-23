use super::database_rules::{self, MAX_VIEWS};
use super::databases::moved;
use super::{Result, Store, db_err};
use rusqlite::{OptionalExtension, Row, params};
use serde::Serialize;

const VIEW_COLUMNS: &str = "id, database_id, name, kind, config, position";

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct DatabaseViewInfo {
    pub id: i64,
    pub database_id: i64,
    pub name: String,
    pub kind: String,
    pub config: String,
    pub position: i64,
}

fn view_from_row(row: &Row) -> rusqlite::Result<DatabaseViewInfo> {
    Ok(DatabaseViewInfo {
        id: row.get(0)?,
        database_id: row.get(1)?,
        name: row.get(2)?,
        kind: row.get(3)?,
        config: row.get(4)?,
        position: row.get(5)?,
    })
}

impl Store {
    pub(super) fn database_views(&self, database_id: i64) -> Result<Vec<DatabaseViewInfo>> {
        let sql = format!("SELECT {VIEW_COLUMNS} FROM database_views WHERE database_id = ?1 ORDER BY position, id");
        let mut statement = self.conn.prepare_cached(&sql).map_err(db_err)?;
        let rows = statement.query_map([database_id], view_from_row).map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }

    fn database_view(&self, id: i64) -> Result<DatabaseViewInfo> {
        let sql = format!("SELECT {VIEW_COLUMNS} FROM database_views WHERE id = ?1");
        self.conn
            .prepare_cached(&sql)
            .map_err(db_err)?
            .query_row([id], view_from_row)
            .optional()
            .map_err(db_err)?
            .ok_or_else(|| "view not found".to_string())
    }

    pub(super) fn insert_view(&self, database_id: i64, kind: &str, name: &str, config: &str, position: i64) -> Result<i64> {
        self.conn
            .execute(
                "INSERT INTO database_views (database_id, kind, name, config, position) VALUES (?1, ?2, ?3, ?4, ?5)",
                params![database_id, kind, name, config, position],
            )
            .map_err(db_err)?;
        Ok(self.conn.last_insert_rowid())
    }

    pub fn add_database_view(&self, database_id: i64, kind: &str, name: &str, config: &str) -> Result<DatabaseViewInfo> {
        let transaction = self.write_transaction()?;
        self.check_database_can_change(database_id)?;
        let kind = database_rules::view_kind(kind)?;
        let name = database_rules::view_name(name)?;
        database_rules::view_config(config)?;
        let views = self.database_views(database_id)?;
        if views.len() >= MAX_VIEWS {
            return Err(format!("a database can have at most {MAX_VIEWS} views"));
        }
        let position = views.last().map_or(0, |view| view.position + 1);
        let id = self.insert_view(database_id, kind, &name, config, position)?;
        self.mark_edited(database_id)?;
        transaction.commit().map_err(db_err)?;
        self.database_view(id)
    }

    pub fn update_database_view(&self, id: i64, name: &str, config: &str) -> Result<DatabaseViewInfo> {
        let transaction = self.write_transaction()?;
        let current = self.database_view(id)?;
        self.check_database_can_change(current.database_id)?;
        let name = database_rules::view_name(name)?;
        database_rules::view_config(config)?;
        let next = DatabaseViewInfo { name, config: config.to_string(), ..current.clone() };
        if next != current {
            self.conn
                .execute("UPDATE database_views SET name = ?1, config = ?2 WHERE id = ?3", params![next.name, next.config, id])
                .map_err(db_err)?;
            self.mark_edited(next.database_id)?;
        }
        transaction.commit().map_err(db_err)?;
        Ok(next)
    }

    pub fn move_database_view(&self, id: i64, index: i64) -> Result<()> {
        let transaction = self.write_transaction()?;
        let view = self.database_view(id)?;
        self.check_database_can_change(view.database_id)?;
        let ids: Vec<i64> = self.database_views(view.database_id)?.iter().map(|view| view.id).collect();
        let order = moved(&ids, id, index);
        if order != ids {
            self.write_order("database_views", &order)?;
            self.mark_edited(view.database_id)?;
        }
        transaction.commit().map_err(db_err)
    }

    pub fn delete_database_view(&self, id: i64) -> Result<()> {
        let transaction = self.write_transaction()?;
        let view = self.database_view(id)?;
        self.check_database_can_change(view.database_id)?;
        if self.database_views(view.database_id)?.len() <= 1 {
            return Err("the last view of a database cannot be deleted".to_string());
        }
        self.conn.execute("DELETE FROM database_views WHERE id = ?1", [id]).map_err(db_err)?;
        self.mark_edited(view.database_id)?;
        transaction.commit().map_err(db_err)
    }
}
