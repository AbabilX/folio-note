use super::{Context, args, outline};
use serde_json::Value;

const DEFAULT_LIMIT: i64 = 50;
const MAX_LIMIT: i64 = 200;

pub fn backlinks(context: &Context, arguments: &Value) -> Result<String, String> {
    let page_id = args::id(arguments, "page_id")?;
    let target = context.store.get_node(page_id)?;
    let limit = args::optional_integer(arguments, "limit")?.unwrap_or(DEFAULT_LIMIT).clamp(1, MAX_LIMIT) as usize;
    let found = context.store.backlinks(page_id, limit)?;
    if found.items.is_empty() {
        return Ok(format!("No page links to {} {page_id} \"{}\".", target.kind, target.title));
    }
    let lines: Vec<String> = found
        .items
        .iter()
        .map(|item| format!("- {} (space {})", outline::node_label(&item.node), item.node.space_id))
        .collect();
    let tail = if found.more { format!("\n(more than {limit}; the rest are not shown)") } else { String::new() };
    Ok(format!("Pages linking to {} {page_id} \"{}\":\n{}{tail}", target.kind, target.title, lines.join("\n")))
}
