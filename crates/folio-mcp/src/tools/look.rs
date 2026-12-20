use super::{Context, args, snapshot};
use folio_store::icon_gallery::{ICON_COLORS, ICON_NAMES};
use serde_json::Value;

pub fn set_icon(context: &Context, arguments: &Value) -> Result<String, String> {
    let node_id = args::id(arguments, "node_id")?;
    let icon = args::text(arguments, "icon")?;
    let before = context.store.get_node(node_id)?;
    let after = context.store.set_node_icon(node_id, icon)?;
    context.store.record_agent_change(node_id, "set_icon", &snapshot(&before), &snapshot(&after))?;
    if after.icon.is_empty() {
        return Ok(format!("Removed the icon of {} {node_id} \"{}\".", after.kind, after.title));
    }
    Ok(format!("Icon of {} {node_id} \"{}\" is now {}.", after.kind, after.title, after.icon))
}

pub fn list_icons() -> Result<String, String> {
    Ok(format!(
        "An icon is one emoji, or hi:<Name>:<color> with a name and a color from these lists. Example: hi:Rocket01:purple.\nNames: {}\nColors: {}",
        ICON_NAMES.join(", "),
        ICON_COLORS.join(", ")
    ))
}

pub fn lock_page(context: &Context, arguments: &Value) -> Result<String, String> {
    let node_id = args::id(arguments, "node_id")?;
    let before = context.store.get_node(node_id)?;
    if before.kind == "folder" {
        return Err("only a page or a file can be locked".to_string());
    }
    if before.locked {
        return Ok(format!("{} {node_id} \"{}\" is already locked.", before.kind, before.title));
    }
    let after = context.store.set_locked(node_id, true)?;
    context.store.record_agent_change(node_id, "lock_page", &snapshot(&before), &snapshot(&after))?;
    Ok(format!("Locked {} {node_id} \"{}\". Only the user can unlock it in Folio Note.", after.kind, after.title))
}
