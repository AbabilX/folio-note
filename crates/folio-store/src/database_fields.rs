use super::database_rules::{self, FieldOption, MAX_FIELDS};
use super::databases::moved;
use super::property_rules::key_of;
use super::{Result, Store, db_err};
use rusqlite::{OptionalExtension, Row, params};
use serde::Serialize;

const FIELD_COLUMNS: &str = "id, database_id, name, kind, options, position";

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct DatabaseField {
    pub id: i64,
    pub database_id: i64,
    pub name: String,
    pub kind: String,
    pub options: Vec<FieldOption>,
    pub position: i64,
}

fn field_from_row(row: &Row) -> rusqlite::Result<DatabaseField> {
    let options: String = row.get(4)?;
    Ok(DatabaseField {
        id: row.get(0)?,
        database_id: row.get(1)?,
        name: row.get(2)?,
        kind: row.get(3)?,
        options: serde_json::from_str(&options).unwrap_or_default(),
        position: row.get(5)?,
    })
}

pub(super) fn options_text(options: &[FieldOption]) -> Result<String> {
    serde_json::to_string(options).map_err(|error| error.to_string())
}

fn lost_an_option(before: &[FieldOption], after: &[FieldOption]) -> bool {
    before.iter().any(|old| !after.iter().any(|new| new.id == old.id))
}

fn check_name_is_free(fields: &[DatabaseField], name: &str, own_id: Option<i64>) -> Result<()> {
    let key = key_of(name);
    if fields.iter().any(|field| Some(field.id) != own_id && key_of(&field.name) == key) {
        return Err("this database already has a field with this name".to_string());
    }
    Ok(())
}

impl Store {
    pub(super) fn database_fields(&self, database_id: i64) -> Result<Vec<DatabaseField>> {
        let sql = format!("SELECT {FIELD_COLUMNS} FROM database_fields WHERE database_id = ?1 ORDER BY position, id");
        let mut statement = self.conn.prepare_cached(&sql).map_err(db_err)?;
        let rows = statement.query_map([database_id], field_from_row).map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }

    pub(super) fn database_field(&self, id: i64) -> Result<DatabaseField> {
        let sql = format!("SELECT {FIELD_COLUMNS} FROM database_fields WHERE id = ?1");
        self.conn
            .prepare_cached(&sql)
            .map_err(db_err)?
            .query_row([id], field_from_row)
            .optional()
            .map_err(db_err)?
            .ok_or_else(|| "field not found".to_string())
    }

    pub(super) fn insert_field(&self, database_id: i64, name: &str, kind: &str, options: &str, position: i64) -> Result<i64> {
        self.conn
            .execute(
                "INSERT INTO database_fields (database_id, name, kind, options, position) VALUES (?1, ?2, ?3, ?4, ?5)",
                params![database_id, name, kind, options, position],
            )
            .map_err(db_err)?;
        Ok(self.conn.last_insert_rowid())
    }

    pub fn add_database_field(&self, database_id: i64, name: &str, kind: &str) -> Result<DatabaseField> {
        let transaction = self.write_transaction()?;
        self.check_database_can_change(database_id)?;
        let name = database_rules::field_name(name)?;
        let kind = database_rules::field_kind(kind)?;
        let fields = self.database_fields(database_id)?;
        if fields.len() >= MAX_FIELDS {
            return Err(format!("a database can have at most {MAX_FIELDS} fields"));
        }
        check_name_is_free(&fields, &name, None)?;
        let position = fields.last().map_or(0, |field| field.position + 1);
        let id = self.insert_field(database_id, &name, kind, "[]", position)?;
        self.mark_edited(database_id)?;
        transaction.commit().map_err(db_err)?;
        self.database_field(id)
    }

    pub fn update_database_field(&self, id: i64, name: &str, options: &[FieldOption]) -> Result<DatabaseField> {
        let transaction = self.write_transaction()?;
        let current = self.database_field(id)?;
        self.check_database_can_change(current.database_id)?;
        let name = database_rules::field_name(name)?;
        let options = database_rules::options(&current.kind, options)?;
        check_name_is_free(&self.database_fields(current.database_id)?, &name, Some(id))?;
        let next = DatabaseField { name, options, ..current.clone() };
        if next != current {
            self.conn
                .execute(
                    "UPDATE database_fields SET name = ?1, options = ?2 WHERE id = ?3",
                    params![next.name, options_text(&next.options)?, id],
                )
                .map_err(db_err)?;
            if lost_an_option(&current.options, &next.options) {
                self.drop_unusable_values(&next)?;
            }
            self.mark_edited(next.database_id)?;
        }
        transaction.commit().map_err(db_err)?;
        Ok(next)
    }

    pub fn move_database_field(&self, id: i64, index: i64) -> Result<()> {
        let transaction = self.write_transaction()?;
        let field = self.database_field(id)?;
        self.check_database_can_change(field.database_id)?;
        let ids: Vec<i64> = self.database_fields(field.database_id)?.iter().map(|field| field.id).collect();
        let order = moved(&ids, id, index);
        if order != ids {
            self.write_order("database_fields", &order)?;
            self.mark_edited(field.database_id)?;
        }
        transaction.commit().map_err(db_err)
    }

    pub fn delete_database_field(&self, id: i64) -> Result<()> {
        let transaction = self.write_transaction()?;
        let field = self.database_field(id)?;
        self.check_database_can_change(field.database_id)?;
        self.conn.execute("DELETE FROM database_fields WHERE id = ?1", [id]).map_err(db_err)?;
        self.mark_edited(field.database_id)?;
        transaction.commit().map_err(db_err)
    }
}
