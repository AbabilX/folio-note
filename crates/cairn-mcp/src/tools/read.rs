use super::{Context, args, doc};
use serde_json::Value;

pub fn read_page(context: &Context, arguments: &Value) -> Result<String, String> {
    let page_id = args::id(arguments, "page_id")?;
    let page = context.store.get_page(page_id)?;
    let markdown = doc::to_markdown(&page.content)?;
    Ok(format!("# {}\n\n{}", page.title, markdown).trim_end().to_string() + "\n")
}
