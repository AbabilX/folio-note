use super::{Context, args, doc, revision, snapshot};
use folio_store::Page;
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
    let check = doc::link_check::note(context, "", &content);
    Ok(format!("Created page {} \"{}\" in space {space_id}.{check}", page.id, page.title))
}

pub fn change_body(
    context: &Context,
    arguments: &Value,
    page_id: i64,
    tool: &str,
    new_doc: impl FnOnce(&str) -> Result<Value, String>,
) -> Result<(Page, String), String> {
    let mut check = String::new();
    let page = context.store.change_page_by_agent(page_id, tool, |before| {
        check_page_revision(arguments, page_id, before)?;
        let after = new_doc(before)?;
        let unchanged = doc::parse(before).as_ref() == Ok(&after);
        let content = (!unchanged).then(|| doc::to_content(&after));
        check = content.as_deref().map(|content| doc::link_check::note(context, before, content)).unwrap_or_default();
        Ok(content)
    })?;
    Ok((page, check))
}

fn check_page_revision(arguments: &Value, page_id: i64, body: &str) -> Result<(), String> {
    if arguments["if_revision"].is_null() {
        return Ok(());
    }
    revision::check(arguments, &doc::to_markdown(body)?, &format!("page {page_id}"), "it with read_page")
}

pub fn update_page(context: &Context, arguments: &Value) -> Result<String, String> {
    let page_id = args::id(arguments, "page_id")?;
    let new_doc = doc::from_markdown(context, args::text(arguments, "markdown")?);
    let (page, check) = change_body(context, arguments, page_id, "update_page", |_| Ok(new_doc))?;
    Ok(format!("Replaced the body of page {page_id} \"{}\".{check}", page.title))
}

pub fn append_to_page(context: &Context, arguments: &Value) -> Result<String, String> {
    let page_id = args::id(arguments, "page_id")?;
    let added = doc::from_markdown(context, args::text(arguments, "markdown")?);
    let (page, check) = change_body(context, arguments, page_id, "append_to_page", |before| Ok(doc::append(&doc::parse(before)?, &added)))?;
    Ok(format!("Added to the end of page {page_id} \"{}\".{check}", page.title))
}
