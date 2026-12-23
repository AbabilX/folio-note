use super::database_describe::structure;
use super::database_names::{built_in, custom, unknown_field};
use super::database_snapshots::change_schema;
use super::{Context, args};
use folio_store::DatabaseField;
use serde_json::{Value, json};

fn default_name(kind: &str) -> String {
    let mut letters = kind.chars();
    letters.next().map(|first| first.to_uppercase().chain(letters).collect()).unwrap_or_default()
}

fn config_for(fields: &[DatabaseField], kind: &str, group_by: &str) -> Result<String, String> {
    let is_calendar = kind == "calendar";
    let (reference, field_kind) = match (custom(fields, group_by), built_in(group_by)) {
        (Some(field), _) => (format!("f:{}", field.id), field.kind.clone()),
        (None, Some((key, _))) => (key.to_string(), key.to_string()),
        (None, None) => return Err(unknown_field(fields, group_by)),
    };
    let (key, allowed, wanted) = if is_calendar {
        ("dateField", ["date"].as_slice(), "Date or a date field")
    } else {
        ("group", ["status", "select", "multi_select", "checkbox"].as_slice(), "Status or a select, multi_select or checkbox field")
    };
    if !allowed.contains(&field_kind.as_str()) {
        return Err(format!("a {kind} view cannot use \"{group_by}\" in group_by; it needs {wanted}"));
    }
    Ok(json!({ key: reference }).to_string())
}

pub fn insert_view(context: &Context, database_id: i64, fields: &[DatabaseField], view: &Value) -> Result<(), String> {
    let kind = args::text(view, "kind")?;
    let name = args::optional_text(view, "name")?.map_or_else(|| default_name(kind), String::from);
    let config = match args::optional_text(view, "group_by")? {
        Some(group_by) => config_for(fields, kind, group_by)?,
        None => "{}".to_string(),
    };
    context.store.add_database_view(database_id, kind, &name, &config).map(|_| ())
}

pub fn add_database_view(context: &Context, arguments: &Value) -> Result<String, String> {
    let database_id = args::id(arguments, "database_id")?;
    change_schema(context, database_id, "add_database_view", |snapshot| {
        insert_view(context, database_id, &snapshot.fields, arguments)?;
        let now = context.store.get_database(database_id)?;
        Ok(format!("Added a view to database {database_id}.\n{}", structure(&now)))
    })
}
