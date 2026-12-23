use super::database_names::{built_in, custom, named_error, shaped, unknown_field};
use super::database_options::{position_of, push_option};
use super::Context;
use folio_store::{DatabaseField, PropertiesChange};
use serde_json::{Map, Value, json};

enum Target<'a> {
    Custom(&'a DatabaseField),
    BuiltIn(&'static str, &'static str),
}

fn resolve<'a>(fields: &'a [DatabaseField], values: &Map<String, Value>) -> Result<Vec<(Target<'a>, Value)>, String> {
    let (mut found, mut taken) = (Vec::new(), Vec::new());
    for (name, value) in values {
        let (key, target) = match (custom(fields, name), built_in(name)) {
            (Some(field), _) => (field.id.to_string(), Target::Custom(field)),
            (None, Some((key, label))) => (key.to_string(), Target::BuiltIn(key, label)),
            (None, None) if ["title", "name"].contains(&shaped(name).as_str()) => {
                return Err("the title is not a value: give title to add_database_row, or use rename_node".to_string());
            }
            (None, None) => return Err(unknown_field(fields, name)),
        };
        if taken.contains(&key) {
            return Err(format!("\"{name}\" is given twice"));
        }
        taken.push(key);
        found.push((target, value.clone()));
    }
    Ok(found)
}

fn text_of(value: &Value) -> Result<String, String> {
    value.as_str().map(String::from).ok_or_else(|| "give a string, or null to clear".to_string())
}

fn checkbox(value: &Value) -> Result<Option<String>, String> {
    match (value.as_bool(), value.as_str()) {
        (Some(true), _) | (_, Some("true" | "1")) => Ok(Some("1".to_string())),
        (Some(false), _) | (_, Some("false" | "0" | "")) => Ok(None),
        _ => Err("give true or false".to_string()),
    }
}

fn option_names(field: &DatabaseField, value: &Value) -> Result<Vec<String>, String> {
    let refused = || "give option names: one string for select, a list of strings for multi_select".to_string();
    let names = match value {
        Value::Array(list) if field.kind == "multi_select" => list.iter().map(|item| item.as_str().map(String::from)).collect(),
        other => other.as_str().map(|name| vec![name.to_string()]),
    };
    let names: Vec<String> = names.ok_or_else(refused)?;
    Ok(names.into_iter().filter(|name| !name.trim().is_empty()).collect())
}

fn chosen(context: &Context, field: &DatabaseField, value: &Value, created: &mut Vec<String>) -> Result<Option<String>, String> {
    let mut options = field.options.clone();
    let mut ids = Vec::new();
    for name in option_names(field, value)? {
        let id = match position_of(&options, &name) {
            Some(index) => options[index].id,
            None => {
                created.push(format!("{}: {name}", field.name));
                push_option(&mut options, &name, 0)
            }
        };
        ids.push(id);
    }
    if options.len() != field.options.len() {
        context.store.update_database_field(field.id, &field.name, &options)?;
    }
    Ok(match (field.kind.as_str(), ids.first()) {
        (_, None) => None,
        ("select", Some(id)) => Some(id.to_string()),
        _ => Some(json!(ids).to_string()),
    })
}

fn stored(context: &Context, field: &DatabaseField, value: &Value, created: &mut Vec<String>) -> Result<Option<String>, String> {
    if value.is_null() {
        return Ok(None);
    }
    match field.kind.as_str() {
        "select" | "multi_select" => chosen(context, field, value, created),
        "checkbox" => checkbox(value),
        "number" if value.is_number() => Ok(Some(value.to_string())),
        _ => text_of(value).map(Some),
    }
}

fn set_built_in(context: &Context, page_id: i64, key: &str, value: Value) -> Result<(), String> {
    let fits = match (&value, key) {
        (Value::Null, _) => true,
        (Value::Array(list), "tags") => list.iter().all(Value::is_string),
        (Value::String(_), "status" | "date" | "url") => true,
        _ => false,
    };
    if !fits {
        let wanted = if key == "tags" { "give a list of strings" } else { "give a string" };
        return Err(wanted.to_string());
    }
    let change: PropertiesChange = serde_json::from_value(json!({ key: value })).map_err(|error| error.to_string())?;
    context.store.set_page_properties(page_id, &change).map(|_| ())
}

pub fn values_of(arguments: &Value) -> Result<Map<String, Value>, String> {
    match &arguments["values"] {
        Value::Null => Ok(Map::new()),
        Value::Object(values) => Ok(values.clone()),
        _ => Err("values must be an object of field name to value".to_string()),
    }
}

pub fn apply(context: &Context, page_id: i64, fields: &[DatabaseField], values: &Map<String, Value>) -> Result<Vec<String>, String> {
    let mut created = Vec::new();
    for (target, value) in resolve(fields, values)? {
        match target {
            Target::Custom(field) => {
                let next = stored(context, field, &value, &mut created);
                next.and_then(|next| context.store.set_row_value(page_id, field.id, next.as_deref()))
                    .map_err(|error| named_error(&field.name, error))?;
            }
            Target::BuiltIn(key, label) => {
                set_built_in(context, page_id, key, value).map_err(|error| named_error(label, error))?;
            }
        }
    }
    Ok(created)
}
