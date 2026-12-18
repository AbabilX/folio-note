use super::write::save_body;
use super::{Context, args, doc};
use serde_json::Value;

pub fn edit_page(context: &Context, arguments: &Value) -> Result<String, String> {
    let page_id = args::id(arguments, "page_id")?;
    let find = args::text(arguments, "find")?;
    let replace = args::text(arguments, "replace")?;
    if find.is_empty() {
        return Err("find is empty; copy the exact text to change from read_page".to_string());
    }
    let page = context.store.get_page(page_id)?;
    let markdown = doc::to_markdown(&page.content)?;
    let count = markdown.matches(find).count();
    if count == 0 {
        return Err(format!(
            "find matched 0 times in page {page_id}. Call read_page and copy the text exactly (markdown, without the # title line)."
        ));
    }
    if count > 1 {
        return Err(format!(
            "find matched {count} times in page {page_id}. Add more surrounding text so it matches exactly once."
        ));
    }
    let edited = markdown.replacen(find, replace, 1);
    let new_doc = doc::from_markdown(context, &edited);
    save_body(context, page_id, "edit_page", &page.content, &new_doc)?;
    Ok(format!("Edited page {page_id} \"{}\".", page.title))
}
