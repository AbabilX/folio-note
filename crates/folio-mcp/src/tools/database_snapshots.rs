use super::Context;
use folio_store::{DatabaseField, DatabaseSnapshot, RowFields};
use serde_json::{Map, Value, json};

pub fn schema(snapshot: &DatabaseSnapshot) -> String {
    json!({ "fields": snapshot.fields, "views": snapshot.views }).to_string()
}

pub fn row_fields(context: &Context, page_id: i64) -> Result<RowFields, String> {
    context.store.get_row_fields(page_id)?.ok_or_else(|| format!("page {page_id} is not a row of a database"))
}

pub fn row_state(context: &Context, page_id: i64) -> Result<Value, String> {
    let row = row_fields(context, page_id)?;
    let values: Map<String, Value> = row
        .fields
        .iter()
        .filter_map(|field| row.values.get(&field.id).map(|value| (field.name.clone(), json!(value))))
        .collect();
    Ok(json!({ "values": values, "properties": context.store.page_properties(page_id)? }))
}

pub fn record_fields(context: &Context, row_id: i64, tool: &str, before: &[DatabaseField]) -> Result<(), String> {
    let row = row_fields(context, row_id)?;
    if row.fields == before {
        return Ok(());
    }
    let (before, after) = (json!({ "fields": before }), json!({ "fields": row.fields }));
    context.store.record_agent_change(row.database.id, tool, &before.to_string(), &after.to_string())
}

pub fn record_schema(context: &Context, database_id: i64, tool: &str, before: &str) -> Result<(), String> {
    let after = schema(&context.store.get_database(database_id)?);
    if after == before {
        return Ok(());
    }
    context.store.record_agent_change(database_id, tool, before, &after)
}

pub fn change_schema<T>(
    context: &Context,
    database_id: i64,
    tool: &str,
    work: impl FnOnce(&DatabaseSnapshot) -> Result<T, String>,
) -> Result<T, String> {
    context.store.in_one_write(|| {
        let snapshot = context.store.get_database(database_id)?;
        let outcome = work(&snapshot)?;
        record_schema(context, database_id, tool, &schema(&snapshot))?;
        Ok(outcome)
    })
}
