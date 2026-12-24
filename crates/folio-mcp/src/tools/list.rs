use super::{Context, args, outline};
use serde_json::Value;

fn with_icon(icon: &str, name: &str) -> String {
    if icon.is_empty() {
        return name.to_string();
    }
    format!("{icon} {name}")
}

pub fn list_spaces(context: &Context) -> Result<String, String> {
    let spaces = context.store.list_spaces()?;
    let lines: Vec<String> = spaces
        .iter()
        .map(|space| format!("{}  {}", space.id, with_icon(&space.icon, &space.name)))
        .collect();
    Ok(lines.join("\n"))
}

pub fn list_tree(context: &Context, arguments: &Value) -> Result<String, String> {
    let space_id = args::id(arguments, "space_id")?;
    let space = context.store.get_space(space_id)?;
    let nodes = context.store.list_nodes(space_id)?;
    if nodes.is_empty() {
        return Ok(format!("(the space \"{}\" is empty)", space.name));
    }
    Ok(outline::render(&nodes, &context.store.list_databases()?))
}
