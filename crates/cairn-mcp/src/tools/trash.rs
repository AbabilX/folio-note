use super::{Context, args, snapshot};
use cairn_store::Node;
use serde_json::Value;

fn subtree(nodes: &[Node], root: i64) -> Vec<i64> {
    let mut ids = vec![root];
    let mut index = 0;
    while index < ids.len() {
        let parent = ids[index];
        ids.extend(nodes.iter().filter(|node| node.parent_id == Some(parent)).map(|node| node.id));
        index += 1;
    }
    ids
}

pub fn trash_node(context: &Context, arguments: &Value) -> Result<String, String> {
    let node_id = args::id(arguments, "node_id")?;
    let node = context.store.get_node(node_id)?;
    let ids = subtree(&context.store.list_nodes(node.space_id)?, node_id);
    for id in &ids {
        context.store.check_unlocked(*id)?;
    }
    context.store.trash_node(node_id)?;
    context.store.record_agent_change(node_id, "trash_node", &snapshot(&node), "")?;
    let inside = match ids.len() - 1 {
        0 => String::new(),
        1 => " and 1 item inside it".to_string(),
        count => format!(" and {count} items inside it"),
    };
    Ok(format!(
        "Moved {} {node_id} \"{}\"{inside} to Trash. Nothing was deleted: the user can restore it from Trash in Folio Note for 30 days.",
        node.kind, node.title
    ))
}

pub fn list_trash(context: &Context, arguments: &Value) -> Result<String, String> {
    let space_id = args::id(arguments, "space_id")?;
    let space = context.store.get_space(space_id)?;
    let items = context.store.list_trash(space_id)?;
    if items.is_empty() {
        return Ok(format!("(Trash in \"{}\" is empty)", space.name));
    }
    let lines: Vec<String> = items
        .iter()
        .map(|node| format!("- [{} {}] {}", node.kind, node.id, node.title))
        .collect();
    Ok(lines.join("\n"))
}

pub fn restore_node(context: &Context, arguments: &Value) -> Result<String, String> {
    let node_id = args::id(arguments, "node_id")?;
    let restored = context.store.restore_node(node_id)?;
    context.store.record_agent_change(restored.id, "restore_node", "", &snapshot(&restored))?;
    let place = match restored.parent_id {
        Some(parent_id) => format!("inside {parent_id}"),
        None => "at the top level".to_string(),
    };
    Ok(format!("Restored {} {} \"{}\" {place}.", restored.kind, restored.id, restored.title))
}
