use super::database_fields::{DatabaseField, options_text};
use super::database_rules::{self, FieldOption, MAX_FIELDS, MAX_VIEWS};
use super::property_cleanup::text_at;
use super::property_rules::key_of;
use super::{Result, Store, db_err};
use rusqlite::{Row, params};
use serde_json::Value;

const LOST_PARTS: &str = "
DELETE FROM databases WHERE page_id NOT IN (SELECT id FROM nodes WHERE kind = 'page');
DELETE FROM database_fields WHERE database_id NOT IN (SELECT page_id FROM databases);
DELETE FROM database_views WHERE database_id NOT IN (SELECT page_id FROM databases);
DELETE FROM database_values WHERE page_id NOT IN (SELECT id FROM nodes WHERE kind = 'page');
DELETE FROM database_values WHERE field_id NOT IN (SELECT id FROM database_fields);
";

struct StoredPart {
    id: i64,
    name: Option<String>,
    kind: Option<String>,
    details: Option<String>,
}

fn part_from_row(row: &Row) -> rusqlite::Result<StoredPart> {
    Ok(StoredPart { id: row.get(0)?, name: text_at(row, 1)?, kind: text_at(row, 2)?, details: text_at(row, 3)? })
}

fn readable_options(text: &str) -> Vec<FieldOption> {
    let items: Vec<Value> = serde_json::from_str(text).unwrap_or_default();
    items.into_iter().filter_map(|item| serde_json::from_value(item).ok()).collect()
}

fn usable_field(part: &StoredPart, database_id: i64, earlier: &[DatabaseField]) -> Option<DatabaseField> {
    let name = database_rules::field_name(part.name.as_deref()?).ok()?;
    let kind = database_rules::field_kind(part.kind.as_deref()?).ok()?;
    let is_taken = earlier.iter().any(|field| key_of(&field.name) == key_of(&name));
    if is_taken || earlier.len() == MAX_FIELDS {
        return None;
    }
    let options = database_rules::usable_options(kind, &readable_options(part.details.as_deref().unwrap_or("[]")));
    Some(DatabaseField { id: part.id, database_id, name, kind: kind.to_string(), options, position: earlier.len() as i64 })
}

fn is_usable_view(part: &StoredPart) -> bool {
    let name_fits = part.name.as_deref().is_some_and(|name| database_rules::view_name(name).is_ok());
    let kind_fits = part.kind.as_deref().is_some_and(|kind| database_rules::view_kind(kind).is_ok());
    let config_fits = part.details.as_deref().is_some_and(|config| database_rules::view_config(config).is_ok());
    name_fits && kind_fits && config_fits
}

impl Store {
    pub(super) fn drop_bad_databases(&self) -> Result<()> {
        let transaction = self.write_transaction()?;
        self.conn.execute_batch(LOST_PARTS).map_err(db_err)?;
        for database_id in self.every_database()? {
            self.clean_fields(database_id)?;
            self.clean_views(database_id)?;
        }
        transaction.commit().map_err(db_err)
    }

    fn every_database(&self) -> Result<Vec<i64>> {
        let mut statement = self.conn.prepare("SELECT page_id FROM databases").map_err(db_err)?;
        let rows = statement.query_map([], |row| row.get(0)).map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }

    fn stored_parts(&self, table: &str, details: &str, database_id: i64) -> Result<Vec<StoredPart>> {
        let sql = format!("SELECT id, name, kind, {details} FROM {table} WHERE database_id = ?1 ORDER BY position, id");
        let mut statement = self.conn.prepare(&sql).map_err(db_err)?;
        let rows = statement.query_map([database_id], part_from_row).map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }

    fn delete_part(&self, table: &str, id: i64) -> Result<()> {
        self.conn.execute(&format!("DELETE FROM {table} WHERE id = ?1"), [id]).map_err(db_err)?;
        Ok(())
    }

    fn clean_fields(&self, database_id: i64) -> Result<()> {
        let mut kept: Vec<DatabaseField> = Vec::new();
        for part in self.stored_parts("database_fields", "options", database_id)? {
            match usable_field(&part, database_id, &kept) {
                Some(field) => kept.push(field),
                None => self.delete_part("database_fields", part.id)?,
            }
        }
        for field in &kept {
            self.conn
                .execute(
                    "UPDATE database_fields SET name = ?1, options = ?2, position = ?3 WHERE id = ?4",
                    params![field.name, options_text(&field.options)?, field.position, field.id],
                )
                .map_err(db_err)?;
            self.drop_unusable_values(field)?;
        }
        Ok(())
    }

    fn clean_views(&self, database_id: i64) -> Result<()> {
        let parts = self.stored_parts("database_views", "config", database_id)?;
        let kept: Vec<i64> = parts.iter().filter(|part| is_usable_view(part)).take(MAX_VIEWS).map(|part| part.id).collect();
        for part in parts.iter().filter(|part| !kept.contains(&part.id)) {
            self.delete_part("database_views", part.id)?;
        }
        if kept.is_empty() {
            return self.insert_first_view(database_id);
        }
        self.write_order("database_views", &kept)
    }
}
