use super::database_describe::structure;
use super::database_fields::insert_field;
use super::database_snapshots::record_schema;
use super::database_views::insert_view;
use super::{Context, args};
use serde_json::Value;

fn list_of<'a>(arguments: &'a Value, key: &str) -> Result<&'a [Value], String> {
    match &arguments[key] {
        Value::Null => Ok(&[]),
        Value::Array(list) if list.iter().all(Value::is_object) => Ok(list),
        _ => Err(format!("{key} must be a list of objects")),
    }
}

pub fn create_database(context: &Context, arguments: &Value) -> Result<String, String> {
    let space_id = args::id(arguments, "space_id")?;
    let parent_id = args::optional_integer(arguments, "parent_id")?;
    let title = args::text(arguments, "title")?;
    let fields = list_of(arguments, "fields")?;
    let views = list_of(arguments, "views")?;
    context.store.in_one_write(|| {
        let node = context.store.create_database(space_id, parent_id, title)?;
        for field in fields {
            insert_field(context, node.id, field)?;
        }
        if !views.is_empty() {
            let snapshot = context.store.get_database(node.id)?;
            for view in views {
                insert_view(context, node.id, &snapshot.fields, view)?;
            }
            context.store.delete_database_view(snapshot.views[0].id)?;
        }
        record_schema(context, node.id, "create_database", "")?;
        let now = structure(&context.store.get_database(node.id)?);
        Ok(format!("Created page {} \"{}\", a database in space {space_id}.\n{now}", node.id, node.title))
    })
}
