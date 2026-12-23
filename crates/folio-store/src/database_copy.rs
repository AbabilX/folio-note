use super::database_fields::options_text;
use super::{Result, Store, db_err};
use serde_json::{Map, Value};
use std::collections::{BTreeMap, HashMap};

type NewFieldIds = HashMap<i64, i64>;

fn new_ref(text: &str, new_ids: &NewFieldIds) -> Option<String> {
    let id: i64 = text.strip_prefix("f:")?.parse().ok()?;
    let is_exact = text == format!("f:{id}");
    new_ids.get(&id).filter(|_| is_exact).map(|new_id| format!("f:{new_id}"))
}

fn with_new_refs(value: Value, new_ids: &NewFieldIds) -> Value {
    match value {
        Value::String(text) => Value::String(new_ref(&text, new_ids).unwrap_or(text)),
        Value::Array(items) => items.into_iter().map(|item| with_new_refs(item, new_ids)).collect(),
        Value::Object(entries) => Value::Object(
            entries
                .into_iter()
                .map(|(key, item)| (new_ref(&key, new_ids).unwrap_or(key), with_new_refs(item, new_ids)))
                .collect::<Map<String, Value>>(),
        ),
        other => other,
    }
}

fn copied_config(config: &str, new_ids: &NewFieldIds) -> String {
    match serde_json::from_str(config) {
        Ok(parsed) => with_new_refs(parsed, new_ids).to_string(),
        Err(_) => "{}".to_string(),
    }
}

impl Store {
    pub(super) fn copy_database_parts(&self, copies: &BTreeMap<i64, i64>) -> Result<()> {
        let mut databases = Vec::new();
        for (source_id, copy_id) in copies {
            if self.is_database(*source_id)? {
                databases.push((*source_id, *copy_id));
            }
        }
        let mut new_ids = NewFieldIds::new();
        for (source_id, copy_id) in &databases {
            self.insert_database(*copy_id)?;
            self.copy_fields(*source_id, *copy_id, &mut new_ids)?;
        }
        for (source_id, copy_id) in &databases {
            self.copy_views(*source_id, *copy_id, &new_ids)?;
        }
        copies.iter().try_for_each(|(source_id, copy_id)| self.copy_values(*source_id, *copy_id, &new_ids))
    }

    fn copy_fields(&self, source_id: i64, copy_id: i64, new_ids: &mut NewFieldIds) -> Result<()> {
        for field in self.database_fields(source_id)? {
            let options = options_text(&field.options)?;
            let new_id = self.insert_field(copy_id, &field.name, &field.kind, &options, field.position)?;
            new_ids.insert(field.id, new_id);
        }
        Ok(())
    }

    fn copy_views(&self, source_id: i64, copy_id: i64, new_ids: &NewFieldIds) -> Result<()> {
        for view in self.database_views(source_id)? {
            self.insert_view(copy_id, &view.kind, &view.name, &copied_config(&view.config, new_ids), view.position)?;
        }
        Ok(())
    }

    fn copy_values(&self, source_id: i64, copy_id: i64, new_ids: &NewFieldIds) -> Result<()> {
        let mut statement = self
            .conn
            .prepare_cached("SELECT field_id, value FROM database_values WHERE page_id = ?1")
            .map_err(db_err)?;
        let rows = statement.query_map([source_id], |row| Ok((row.get::<_, i64>(0)?, row.get::<_, String>(1)?))).map_err(db_err)?;
        for (field_id, value) in rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)? {
            let new_field_id = new_ids.get(&field_id).copied().unwrap_or(field_id);
            self.write_value(copy_id, new_field_id, Some(&value))?;
        }
        Ok(())
    }
}
