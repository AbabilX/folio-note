use super::schemas::{id_field, text_field, tool};
use serde_json::{Value, json};

fn node_only(name: &str, description: &str, read_only: bool) -> Value {
    tool(name, description, json!({ "node_id": id_field("Id of a page or file.") }), &["node_id"], read_only)
}

pub fn look_tools() -> Vec<Value> {
    vec![
        tool(
            "create_space",
            "Create a new space (a top-level workspace). At most 50 spaces. Returns its id for create_page and create_folder. Spaces cannot be deleted by agents.",
            json!({ "name": text_field("Space name, up to 40 characters."), "icon": text_field("Optional: one emoji.") }),
            &["name"],
            false,
        ),
        tool(
            "rename_space",
            "Rename a space, and optionally change its emoji.",
            json!({ "space_id": id_field("Space id from list_spaces."), "name": text_field("New name."), "icon": text_field("Optional: one emoji. Left as it is when omitted.") }),
            &["space_id", "name"],
            false,
        ),
        tool(
            "set_icon",
            "Set the icon of a page, folder or file: one emoji, or hi:<Name>:<color> from list_icons. An empty string removes it. Locked pages are refused.",
            json!({ "node_id": id_field("Id of the page, folder or file."), "icon": text_field("One emoji, or e.g. hi:Rocket01:purple.") }),
            &["node_id", "icon"],
            false,
        ),
        tool("list_icons", "List the gallery icon names and colors that set_icon accepts in the hi:<Name>:<color> form.", json!({}), &[], true),
        node_only("pin_node", "Pin a page or file to Essentials (the user's quick-access shelf). At most 12; folders cannot be pinned.", false),
        node_only("unpin_node", "Remove a page or file from Essentials.", false),
        tool("list_essentials", "List the pages and files pinned to Essentials, in order.", json!({}), &[], true),
        node_only("lock_page", "Lock a page or file so nothing can change it, including agents. Agents cannot unlock: only the user can, in Folio Note.", false),
    ]
}
