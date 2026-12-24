use super::Context;
use folio_store::Node;

pub fn text(nodes: &[Node], database_id: i64) -> String {
    let rows = nodes.iter().filter(|node| node.parent_id == Some(database_id) && node.kind == "page").count();
    let noun = if rows == 1 { "row" } else { "rows" };
    format!("database, {rows} {noun}, use read_database")
}

pub fn database_line(context: &Context, node_id: i64) -> String {
    let is_database = context.store.list_databases().is_ok_and(|ids| ids.contains(&node_id));
    if !is_database {
        return String::new();
    }
    let nodes = context.store.get_node(node_id).and_then(|node| context.store.list_nodes(node.space_id));
    nodes.map(|nodes| format!(" · {}", text(&nodes, node_id))).unwrap_or_default()
}
