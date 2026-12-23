use super::recent_time::format_local;
use super::properties::shown_tag;
use super::{Context, args, outline};
use folio_store::PageFilter;
use serde_json::Value;

const SHOWN_TAGS: usize = 200;
const DEFAULT_PAGES: i64 = 50;
const MAX_PAGES: i64 = 200;

fn counted(count: i64, word: &str) -> String {
    let ending = if count == 1 { "" } else { "s" };
    format!("{count} {word}{ending}")
}

pub fn list_tags(context: &Context, arguments: &Value) -> Result<String, String> {
    let tags = context.store.list_tags(args::optional_integer(arguments, "space_id")?)?;
    if tags.is_empty() {
        return Ok("No tags yet.".to_string());
    }
    let shown = if tags.len() > SHOWN_TAGS { format!(" (showing {SHOWN_TAGS})") } else { String::new() };
    let lines: Vec<String> = tags
        .iter()
        .take(SHOWN_TAGS)
        .map(|entry| format!("- {} · {}", shown_tag(&entry.tag), counted(entry.count, "page")))
        .collect();
    Ok(format!("{}, most used first{shown}:\n{}", counted(tags.len() as i64, "tag"), lines.join("\n")))
}

fn read_filter(arguments: &Value) -> Result<PageFilter, String> {
    let text = |key: &str| args::optional_text(arguments, key).map(|value| value.map(String::from));
    let limit = args::optional_integer(arguments, "limit")?.unwrap_or(DEFAULT_PAGES);
    Ok(PageFilter {
        tag: text("tag")?,
        status: text("status")?,
        space_id: args::optional_integer(arguments, "space_id")?,
        limit: Some(limit.clamp(1, MAX_PAGES)),
    })
}

pub fn find_pages(context: &Context, arguments: &Value) -> Result<String, String> {
    let filter = read_filter(arguments)?;
    let nodes = context.store.find_pages(&filter)?;
    if nodes.is_empty() {
        return Ok("No pages match.".to_string());
    }
    let lines: Vec<String> = nodes
        .iter()
        .map(|node| format!("- {} (space {}) · {}", outline::node_label(node), node.space_id, format_local(node.updated_at)))
        .collect();
    let full = filter.limit.is_some_and(|limit| nodes.len() as i64 == limit);
    let cut = if full { format!("; stopped at the limit of {}", nodes.len()) } else { String::new() };
    Ok(format!("Pages found, newest edited first (times are the user's local time){cut}:\n{}", lines.join("\n")))
}
