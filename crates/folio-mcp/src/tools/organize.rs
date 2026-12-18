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
    let space_arg = args::optional_integer(arguments, "space_id")?;
    let index = args::optional_integer(arguments, "index")?.unwrap_or(i64::MAX);
    context.store.check_unlocked(node_id)?;
    let before = context.store.get_node(node_id)?;
    let target_space_id = match (space_arg, parent_id) {
        (Some(space_id), _) => space_id,
        (None, Some(pid)) => context.store.get_node(pid).map_err(|_| "parent not found".to_string())?.space_id,
        (None, None) => before.space_id,
    };
    context.store.move_node_to_space(node_id, target_space_id, parent_id, index)?;
    let after = context.store.get_node(node_id)?;
    context.store.record_agent_change(node_id, "move_node", &snapshot(&before), &snapshot(&after))?;
    let place = match parent_id {
        Some(parent_id) => format!("inside {parent_id}"),
        None => "to the top level".to_string(),
    };
    if target_space_id != before.space_id {
        return Ok(format!(
            "Moved {} {node_id} \"{}\" to space {target_space_id} {place} at position {}.",
            after.kind, after.title, after.position
        ));
    }
    Ok(format!("Moved {} {node_id} \"{}\" {place} at position {}.", after.kind, after.title, after.position))
}

pub fn duplicate_node(context: &Context, arguments: &Value) -> Result<String, String> {
    let node_id = args::id(arguments, "node_id")?;
    let copy = context.store.duplicate_node(node_id)?;
    context.store.record_agent_change(copy.id, "duplicate_node", "", &snapshot(&copy))?;
    Ok(format!("Duplicated {} {node_id} as {} {} \"{}\".", copy.kind, copy.kind, copy.id, copy.title))
}
