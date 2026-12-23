use super::database_fields::DatabaseField;
use super::database_value_rules::{stored_value, usable_value};
use super::property_cleanup::text_at;
use super::{Result, Store, db_err};
use rusqlite::{OptionalExtension, params};
use std::collections::BTreeMap;

pub type RowValues = BTreeMap<i64, String>;

impl Store {
    fn row_value(&self, page_id: i64, field_id: i64) -> Result<Option<String>> {
        self.conn
            .query_row(
                "SELECT value FROM database_values WHERE page_id = ?1 AND field_id = ?2",
                [page_id, field_id],
                |row| row.get(0),
            )
            .optional()
            .map_err(db_err)
    }

    pub(super) fn write_value(&self, page_id: i64, field_id: i64, value: Option<&str>) -> Result<()> {
        let written = match value {
            Some(text) => self.conn.execute(
                "INSERT OR REPLACE INTO database_values (page_id, field_id, value) VALUES (?1, ?2, ?3)",
                params![page_id, field_id, text],
            ),
            None => self.conn.execute("DELETE FROM database_values WHERE page_id = ?1 AND field_id = ?2", [page_id, field_id]),
        };
        written.map(|_| ()).map_err(db_err)
    }

    pub fn set_row_value(&self, page_id: i64, field_id: i64, value: Option<&str>) -> Result<()> {
        let transaction = self.write_transaction()?;
        let page = self.get_node(page_id)?;
        if page.kind != "page" {
            return Err("only a page can be a row".to_string());
        }
        let field = self.database_field(field_id)?;
        if page.parent_id != Some(field.database_id) {
            return Err("this field belongs to another database".to_string());
        }
        self.check_unlocked(page_id)?;
        let next = stored_value(&field.kind, &field.options, value.unwrap_or_default())?;
        if next != self.row_value(page_id, field_id)? {
            self.write_value(page_id, field_id, next.as_deref())?;
            self.mark_edited(page_id)?;
        }
        transaction.commit().map_err(db_err)
    }

    pub(super) fn values_of_page(&self, page_id: i64, database_id: i64) -> Result<RowValues> {
        let mut statement = self
            .conn
            .prepare_cached(
                "SELECT field_id, value FROM database_values JOIN database_fields ON database_fields.id = field_id
                 WHERE page_id = ?1 AND database_id = ?2",
            )
            .map_err(db_err)?;
        let rows = statement.query_map([page_id, database_id], |row| Ok((row.get(0)?, row.get(1)?))).map_err(db_err)?;
        rows.collect::<rusqlite::Result<RowValues>>().map_err(db_err)
    }

    pub(super) fn drop_unusable_values(&self, field: &DatabaseField) -> Result<()> {
        let mut statement = self
            .conn
            .prepare_cached("SELECT nodes.id, value FROM database_values JOIN nodes ON nodes.id = page_id WHERE field_id = ?1")
            .map_err(db_err)?;
        let rows = statement.query_map([field.id], |row| Ok((row.get::<_, i64>(0)?, text_at(row, 1)?))).map_err(db_err)?;
        let stored = rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)?;
        for (page_id, value) in stored {
            let usable = value.as_deref().and_then(|text| usable_value(&field.kind, &field.options, text));
            if usable.is_none() || usable != value {
                self.write_value(page_id, field.id, usable.as_deref())?;
            }
        }
        Ok(())
    }
}
