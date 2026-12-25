use super::database_input::{apply, values_of};
use super::database_snapshots::{record_fields, row_fields, row_state};
use super::{Context, args, doc};
use serde_json::{Value, json};

fn options_note(created: &[String]) -> String {
    if created.is_empty() {
        return String::new();
    }
    format!("\nNew options: {}", created.join("; "))
}

fn changed_names(before: &Value, after: &Value) -> Vec<String> {
    let labels = [("status", "Status"), ("date", "Date"), ("tags", "Tags"), ("url", "Link")];
    let mut names: Vec<String> = Vec::new();
    for state in [&before["values"], &after["values"]] {
        for name in state.as_object().into_iter().flat_map(|values| values.keys()) {
            if before["values"][name] != after["values"][name] && !names.contains(name) {
                names.push(name.clone());
            }
        }
    }
    let built_ins = labels.into_iter().filter(|(key, _)| before["properties"][key] != after["properties"][key]);
    names.extend(built_ins.map(|(_, label)| label.to_string()));
    names
}

pub fn add_database_row(context: &Context, arguments: &Value) -> Result<String, String> {
    let database_id = args::id(arguments, "database_id")?;
    let title = args::text(arguments, "title")?;
    let markdown = args::optional_text(arguments, "markdown")?.unwrap_or_default();
    let values = values_of(arguments)?;
    context.store.in_one_write(|| {
        let space_id = context.store.get_node(database_id)?.space_id;
        let page = context.store.create_node(space_id, Some(database_id), "page", title, None)?;
        let fields = context.store.get_row_fields(page.id)?.ok_or("this page is not a database")?.fields;
        let content = match markdown.trim() {
            "" => String::new(),
            _ => doc::to_content(&doc::from_markdown(context, markdown)),
        };
        context.store.save_page_by_agent(page.id, &content)?;
        let created = apply(context, page.id, &fields, &values)?;
        let mut after = row_state(context, page.id)?;
        after["node"] = json!(page);
        after["content"] = json!(content);
        context.store.record_agent_change(page.id, "add_database_row", "", &after.to_string())?;
        record_fields(context, page.id, "add_database_row", &fields)?;
        let note = options_note(&created);
        let check = doc::link_check::note(context, "", &content);
        Ok(format!("Created page {} \"{}\" as a row of database {database_id}.{note}{check}", page.id, page.title))
    })
}

pub fn set_row_values(context: &Context, arguments: &Value) -> Result<String, String> {
    let page_id = args::id(arguments, "page_id")?;
    let values = values_of(arguments)?;
    if values.is_empty() {
        return Err("values is required: an object of field name to value".to_string());
    }
    context.store.in_one_write(|| {
        let before = row_state(context, page_id)?;
        let page = context.store.get_node(page_id)?;
        let row = row_fields(context, page_id)?;
        let created = apply(context, page_id, &row.fields, &values)?;
        let after = row_state(context, page_id)?;
        record_fields(context, page_id, "set_row_values", &row.fields)?;
        let names = changed_names(&before, &after);
        if names.is_empty() {
            return Ok(format!("No change: row {page_id} \"{}\" already has these values.", page.title));
        }
        context.store.record_agent_change(page_id, "set_row_values", &before.to_string(), &after.to_string())?;
        Ok(format!("Updated row {page_id} \"{}\": {}.{}", page.title, names.join(", "), options_note(&created)))
    })
}
