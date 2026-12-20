use super::{Context, args, outline};
use folio_store::MAX_ESSENTIALS;
use serde_json::Value;

fn pinned_ids(context: &Context) -> Result<Vec<i64>, String> {
    Ok(context.store.list_essentials()?.iter().map(|node| node.id).collect())
}

pub fn list_essentials(context: &Context) -> Result<String, String> {
    let nodes = context.store.list_essentials()?;
    if nodes.is_empty() {
        return Ok("(Essentials is empty)".to_string());
    }
    let lines: Vec<String> = nodes.iter().map(|node| format!("- {} (space {})", outline::node_label(node), node.space_id)).collect();
    Ok(lines.join("\n"))
}

pub fn pin_node(context: &Context, arguments: &Value) -> Result<String, String> {
    let node_id = args::id(arguments, "node_id")?;
    context.store.pin_essential(node_id)?;
    let node = context.store.get_node(node_id)?;
    Ok(format!("Pinned {} {node_id} \"{}\" to Essentials ({} of {MAX_ESSENTIALS} used).", node.kind, node.title, pinned_ids(context)?.len()))
}

pub fn unpin_node(context: &Context, arguments: &Value) -> Result<String, String> {
    let node_id = args::id(arguments, "node_id")?;
    let node = context.store.get_node(node_id)?;
    if !pinned_ids(context)?.contains(&node_id) {
        return Ok(format!("{} {node_id} \"{}\" was not in Essentials.", node.kind, node.title));
    }
    context.store.unpin_essential(node_id)?;
    Ok(format!("Removed {} {node_id} \"{}\" from Essentials.", node.kind, node.title))
}
