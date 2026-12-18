use super::{Context, args, snapshot};
use serde_json::Value;

pub fn rename_node(context: &Context, arguments: &Value) -> Result<String, String> {
    let node_id = args::id(arguments, "node_id")?;
    let title = args::text(arguments, "title")?;
    let before = context.store.get_node(node_id)?;
    let icon = args::optional_text(arguments, "icon")?.unwrap_or(&before.icon);
    let after = context.store.rename_node(node_id, title, icon)?;
    context.store.record_agent_change(node_id, "rename_node", &snapshot(&before), &snapshot(&after))?;
    Ok(format!("Renamed {} {node_id} to \"{}\".", after.kind, after.title))
}

pub fn move_node(context: &Context, arguments: &Value) -> Result<String, String> {
    let node_id = args::id(arguments, "node_id")?;
    let parent_id = args::optional_integer(arguments, "parent_id")?;
    let index = args::optional_integer(arguments, "index")?.unwrap_or(i64::MAX);
    context.store.check_unlocked(node_id)?;
    let before = context.store.get_node(node_id)?;
    context.store.move_node(node_id, parent_id, index)?;
    let after = context.store.get_node(node_id)?;
    context.store.record_agent_change(node_id, "move_node", &snapshot(&before), &snapshot(&after))?;
    let place = match parent_id {
        Some(parent_id) => format!("inside {parent_id}"),
        None => "to the top level".to_string(),
    };
    Ok(format!("Moved {} {node_id} {place} at position {}.", after.kind, after.position))
}
