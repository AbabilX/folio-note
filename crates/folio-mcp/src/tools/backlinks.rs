use super::{Context, args, outline};
use folio_store::extract_page_links;
use serde_json::Value;

const DEFAULT_LIMIT: i64 = 50;
const MAX_LIMIT: i64 = 200;

pub fn backlinks(context: &Context, arguments: &Value) -> Result<String, String> {
    let page_id = args::id(arguments, "page_id")?;
    let target = context.store.get_node(page_id)?;
    let limit = args::optional_integer(arguments, "limit")?.unwrap_or(DEFAULT_LIMIT).clamp(1, MAX_LIMIT) as usize;
    let needle = format!("page/{page_id}");
    let mut lines = Vec::new();
    let mut more = false;
    context.store.each_text_source(None, &mut |node, content| {
        let links_here = node.kind == "page" && node.id != page_id && content.contains(&needle) && extract_page_links(content).contains(&page_id);
        if !links_here {
            return true;
        }
        if lines.len() >= limit {
            more = true;
            return false;
        }
        lines.push(format!("- {} (space {})", outline::node_label(node), node.space_id));
        true
    })?;
    if lines.is_empty() {
        return Ok(format!("No page links to {} {page_id} \"{}\".", target.kind, target.title));
    }
    let tail = if more { format!("\n(more than {limit}; the rest are not shown)") } else { String::new() };
    Ok(format!("Pages linking to {} {page_id} \"{}\":\n{}{tail}", target.kind, target.title, lines.join("\n")))
}
