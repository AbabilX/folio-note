use super::database_describe::structure;
use super::database_names::{existing, named_error};
use super::database_options::{highest_id, position_of, push_option};
use super::database_snapshots::change_schema;
use super::{Context, args};
use folio_store::{DatabaseField, DatabaseSnapshot, FieldOption};
use serde_json::{Map, Value, json};

fn names_in(arguments: &Value, key: &str) -> Result<Vec<String>, String> {
    let refused = || format!("{key} must be a list of strings");
    match &arguments[key] {
        Value::Null => Ok(Vec::new()),
        Value::Array(list) => list.iter().map(|name| name.as_str().map(String::from).ok_or_else(refused)).collect(),
        _ => Err(refused()),
    }
}

fn found(options: &[FieldOption], name: &str) -> Result<usize, String> {
    position_of(options, name).ok_or_else(|| format!("there is no option \"{name}\""))
}

fn edited_options(current: &[FieldOption], arguments: &Value) -> Result<Vec<FieldOption>, String> {
    let mut options = current.to_vec();
    let renames = match &arguments["rename_options"] {
        Value::Null => &[][..],
        Value::Array(list) => list,
        _ => return Err("rename_options must be a list of {from, to}".to_string()),
    };
    for rename in renames {
        let index = found(&options, args::text(rename, "from")?)?;
        options[index].name = args::text(rename, "to")?.to_string();
    }
    for name in names_in(arguments, "remove_options")? {
        options.remove(found(&options, &name)?);
    }
    for name in names_in(arguments, "add_options")? {
        push_option(&mut options, &name, highest_id(current));
    }
    Ok(options)
}

pub fn insert_field(context: &Context, database_id: i64, field: &Value) -> Result<(), String> {
    let name = args::text(field, "name")?;
    let kind = args::text(field, "kind")?;
    let mut options = Vec::new();
    for option in names_in(field, "options")? {
        push_option(&mut options, &option, 0);
    }
    let add = || {
        let added = context.store.add_database_field(database_id, name, kind)?;
        if options.is_empty() {
            return Ok(());
        }
        context.store.update_database_field(added.id, &added.name, &options).map(|_| ())
    };
    add().map_err(|error| named_error(name, error))
}

fn with_values(snapshot: &DatabaseSnapshot, field: &DatabaseField) -> Value {
    let values: Map<String, Value> = snapshot
        .rows
        .iter()
        .filter_map(|row| row.values.get(&field.id).map(|value| (row.node.id.to_string(), json!(value))))
        .collect();
    json!({ "field": field, "values": values })
}

fn answer(context: &Context, database_id: i64, done: &str) -> Result<String, String> {
    let now = context.store.get_database(database_id)?;
    Ok(format!("{done} in database {database_id}.\n{}", structure(&now)))
}

pub fn add_database_field(context: &Context, arguments: &Value) -> Result<String, String> {
    let database_id = args::id(arguments, "database_id")?;
    change_schema(context, database_id, "add_database_field", |_| {
        insert_field(context, database_id, arguments)?;
        answer(context, database_id, "Added a field")
    })
}

pub fn update_database_field(context: &Context, arguments: &Value) -> Result<String, String> {
    let database_id = args::id(arguments, "database_id")?;
    let name = args::text(arguments, "field")?;
    let changes = ["new_name", "add_options", "rename_options", "remove_options"];
    if changes.iter().all(|key| arguments[*key].is_null()) {
        return Err(format!("give at least one of {}", changes.join(", ")));
    }
    let new_name = args::optional_text(arguments, "new_name")?;
    change_schema(context, database_id, "update_database_field", |snapshot| {
        let field = existing(&snapshot.fields, name)?;
        edited_options(&field.options, arguments)
            .and_then(|options| context.store.update_database_field(field.id, new_name.unwrap_or(&field.name), &options))
            .map_err(|error| named_error(&field.name, error))?;
        if !names_in(arguments, "remove_options")?.is_empty() {
            context.store.record_agent_change(database_id, "update_database_field", &with_values(snapshot, field).to_string(), "")?;
        }
        answer(context, database_id, "Updated the field")
    })
}

pub fn delete_database_field(context: &Context, arguments: &Value) -> Result<String, String> {
    let database_id = args::id(arguments, "database_id")?;
    let name = args::text(arguments, "field")?;
    context.store.in_one_write(|| {
        let snapshot = context.store.get_database(database_id)?;
        let field = existing(&snapshot.fields, name)?;
        let before = with_values(&snapshot, field);
        let count = before["values"].as_object().map_or(0, Map::len);
        context.store.delete_database_field(field.id)?;
        context.store.record_agent_change(database_id, "delete_database_field", &before.to_string(), "")?;
        answer(context, database_id, &format!("Deleted the field \"{}\" and its {count} values", field.name))
    })
}
