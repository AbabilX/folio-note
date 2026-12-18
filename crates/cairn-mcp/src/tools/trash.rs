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
        "Moved {} {node_id} \"{}\"{inside} to Trash. Nothing was deleted: the user can restore it from Trash in Cairn for 30 days.",
        node.kind, node.title
    ))
}
