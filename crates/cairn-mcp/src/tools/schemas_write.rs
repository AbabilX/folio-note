use super::schemas::{id_field, text_field, tool};
use serde_json::{Value, json};

const MARKDOWN_HELP: &str = "Markdown body: headings, **bold**, lists, `- [ ] to-do`, tables, ``` code ```, > quotes.";

fn placement() -> Value {
    json!({
        "space_id": id_field("Space id from list_spaces."),
        "parent_id": id_field("Optional folder or page id to put it inside. Leave out for the top level."),
        "title": text_field("Title shown in the sidebar.")
    })
}

pub fn write_tools() -> Vec<Value> {
    let mut page_fields = placement();
    page_fields["markdown"] = text_field(&format!("Optional. {MARKDOWN_HELP}"));
    vec![
        tool(
            "create_page",
            "Create a new page, optionally with a markdown body. Returns the new page id. Do not repeat the title as a heading in the body.",
            page_fields,
            &["space_id", "title"],
            false,
        ),
        tool(
            "create_folder",
            "Create a new folder to group pages. Returns the new folder id.",
            placement(),
            &["space_id", "title"],
            false,
        ),
        tool(
            "update_page",
            "Replace the whole body of a page with new markdown. The title stays. Prefer edit_page or append_to_page for small changes.",
            json!({ "page_id": id_field("Page id."), "markdown": text_field(MARKDOWN_HELP) }),
            &["page_id", "markdown"],
            false,
        ),
        tool(
            "append_to_page",
            "Add markdown blocks at the end of a page, keeping everything already there.",
            json!({ "page_id": id_field("Page id."), "markdown": text_field(MARKDOWN_HELP) }),
            &["page_id", "markdown"],
            false,
        ),
        tool(
            "edit_page",
            "Change one exact piece of a page's markdown. `find` must appear exactly once in the body from read_page; otherwise nothing changes and you are told how many times it matched.",
            json!({
                "page_id": id_field("Page id."),
                "find": text_field("Exact text copied from read_page (without the # title line)."),
                "replace": text_field("Text to put in its place (markdown). Empty string removes it.")
            }),
            &["page_id", "find", "replace"],
            false,
        ),
        tool(
            "rename_node",
            "Rename a page, folder or file, and optionally set its icon (an emoji).",
            json!({
                "node_id": id_field("Id of the page, folder or file."),
                "title": text_field("New title."),
                "icon": text_field("Optional emoji icon. Leave out to keep the current one; \"\" removes it.")
            }),
            &["node_id", "title"],
            false,
        ),
        tool(
            "move_node",
            "Move a page, folder or file inside another folder or page of the same space, or to the top level.",
            json!({
                "node_id": id_field("Id of the item to move."),
                "parent_id": { "type": ["integer", "null"], "description": "New parent id, or null for the top level." },
                "index": { "type": "integer", "description": "Position among the new siblings, 0 = first. Leave out to put it last.", "minimum": 0 }
            }),
            &["node_id", "parent_id"],
            false,
        ),
        tool(
            "attach_file",
            "Copy a file from this computer into Cairn and add it as a file block at the end of a page. Give an absolute path. Max 200 MB; folders are refused.",
            json!({
                "page_id": id_field("Page to add the file to."),
                "path": text_field("Absolute path of the local file, e.g. /Users/me/Desktop/report.pdf.")
            }),
            &["page_id", "path"],
            false,
        ),
    ]
}
