use super::{Context, args, doc, snapshot};
use serde_json::{Value, json};

fn parent_and_space(arguments: &Value) -> Result<(i64, Option<i64>), String> {
    Ok((args::id(arguments, "space_id")?, args::optional_integer(arguments, "parent_id")?))
}

pub fn create_folder(context: &Context, arguments: &Value) -> Result<String, String> {
    let (space_id, parent_id) = parent_and_space(arguments)?;
    let title = args::text(arguments, "title")?;
    let folder = context.store.create_node(space_id, parent_id, "folder", title, None)?;
    context.store.record_agent_change(folder.id, "create_folder", "", &snapshot(&folder))?;
    Ok(format!("Created folder {} \"{}\" in space {space_id}.", folder.id, folder.title))
}

pub fn create_page(context: &Context, arguments: &Value) -> Result<String, String> {
    let (space_id, parent_id) = parent_and_space(arguments)?;
    let title = args::text(arguments, "title")?;
    let content = match args::optional_text(arguments, "markdown")? {
        Some(markdown) if !markdown.trim().is_empty() => doc::to_content(&doc::from_markdown(context, markdown)),
        _ => String::new(),
    };
    let page = context.store.create_node(space_id, parent_id, "page", title, None)?;
    if let Err(message) = context.store.save_page_by_agent(page.id, &content) {
        let _ = context.store.delete_node(page.id);
        return Err(message);
    }
    let after = json!({ "node": page, "content": content }).to_string();
    context.store.record_agent_change(page.id, "create_page", "", &after)?;
    Ok(format!("Created page {} \"{}\" in space {space_id}.", page.id, page.title))
}

pub fn save_body(context: &Context, page_id: i64, tool: &str, before: &str, new_doc: &Value) -> Result<(), String> {
    if doc::parse(before).as_ref() == Ok(new_doc) {
        return Ok(());
    }
    let after = doc::to_content(new_doc);
    context.store.save_page_by_agent(page_id, &after)?;
    context.store.record_agent_change(page_id, tool, before, &after)
}

pub fn update_page(context: &Context, arguments: &Value) -> Result<String, String> {
    let page_id = args::id(arguments, "page_id")?;
    let markdown = args::text(arguments, "markdown")?;
    let page = context.store.get_page(page_id)?;
    let new_doc = doc::from_markdown(context, markdown);
    save_body(context, page_id, "update_page", &page.content, &new_doc)?;
    Ok(format!("Replaced the body of page {page_id} \"{}\".", page.title))
}

pub fn append_to_page(context: &Context, arguments: &Value) -> Result<String, String> {
    let page_id = args::id(arguments, "page_id")?;
    let markdown = args::text(arguments, "markdown")?;
    let page = context.store.get_page(page_id)?;
    let current = doc::parse(&page.content)?;
    let added = doc::from_markdown(context, markdown);
    save_body(context, page_id, "append_to_page", &page.content, &doc::append(&current, &added))?;
    Ok(format!("Added to the end of page {page_id} \"{}\".", page.title))
}
