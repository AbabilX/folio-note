use super::recent_time::{format_local, parse_since};
use super::{Context, args, outline};
use folio_store::now_millis;
use serde_json::Value;

const DEFAULT_LIMIT: i64 = 20;
const MAX_LIMIT: i64 = 100;

pub fn recent_pages(context: &Context, arguments: &Value) -> Result<String, String> {
    let space_id = args::optional_integer(arguments, "space_id")?;
    if let Some(space_id) = space_id {
        context.store.get_space(space_id)?;
    }
    let since = match args::optional_text(arguments, "since")? {
        Some(text) => Some((text, parse_since(text, now_millis())?)),
        None => None,
    };
    let limit = args::optional_integer(arguments, "limit")?.unwrap_or(DEFAULT_LIMIT).clamp(1, MAX_LIMIT);
    let nodes = context.store.recent_nodes(space_id, since.map_or(0, |(_, millis)| millis), limit)?;
    if nodes.is_empty() {
        return Ok(match since {
            Some((text, _)) => format!("Nothing changed since {}.", text.trim()),
            None => "No pages yet.".to_string(),
        });
    }
    let lines: Vec<String> = nodes
        .iter()
        .map(|node| format!("- {} (space {}) · {}", outline::node_label(node), node.space_id, format_local(node.updated_at)))
        .collect();
    Ok(format!("Recently changed, newest first (times are the user's local time):\n{}", lines.join("\n")))
}
