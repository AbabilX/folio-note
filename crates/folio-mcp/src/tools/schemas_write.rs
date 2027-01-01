use super::schemas::{id_field, text_field, tool};
use super::schemas_lines::revision_field;
use serde_json::{Value, json};

const MARKDOWN_HELP: &str = "Markdown body: headings, **bold**, lists, `- [ ] to-do`, tables, ``` code ```, > quotes, > 💡 callouts, <details> toggles, ::::columns, $math$, ```mermaid.";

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
            "Replace the whole body of a page with new markdown. The title stays. Only for brand-new content or a full rewrite the user asked for; to change part of a page use edit_lines, insert_lines, delete_lines or replace_section.",
            json!({ "page_id": id_field("Page id."), "markdown": text_field(MARKDOWN_HELP), "if_revision": revision_field() }),
            &["page_id", "markdown"],
            false,
        ),
        tool(
            "append_to_page",
            "Add markdown blocks at the end of a page, keeping everything already there.",
            json!({ "page_id": id_field("Page id."), "markdown": text_field(MARKDOWN_HELP), "if_revision": revision_field() }),
            &["page_id", "markdown"],
            false,
        ),
        tool(
            "rename_node",
            "Rename a page, folder or file, and optionally set its icon (an emoji, a gallery icon or a saved picture).",
            json!({
                "node_id": id_field("Id of the page, folder or file."),
                "title": text_field("New title."),
                "icon": text_field("Optional icon: an emoji, or a gallery icon written hi:<Name>:<color> (for example hi:Rocket01:blue; colors: gray, red, orange, yellow, green, teal, blue, purple, pink, brown). Unknown gallery names are refused. An uploaded picture is written img:<attachment id> and must name an image already saved in Folio Note (PNG, JPEG, WebP or GIF); you cannot upload new pictures here. Leave out to keep the current one; \"\" removes it.")
            }),
            &["node_id", "title"],
            false,
        ),
        tool(
            "move_node",
            "Move a page, folder or file inside another folder or page (in the same space or another space), or to the top level of a space.",
            json!({
                "node_id": id_field("Id of the item to move."),
                "parent_id": { "type": ["integer", "null"], "description": "New parent id, or null for the top level." },
                "space_id": id_field("Optional target space id when moving to another space's top level or a specific space."),
                "index": { "type": "integer", "description": "Position among the new siblings, 0 = first. Leave out to put it last.", "minimum": 0 }
            }),
            &["node_id", "parent_id"],
            false,
        ),
        tool(
            "duplicate_node",
            "Make a copy of a page, folder or file (including everything inside it) right below the original. Returns the new id.",
            json!({ "node_id": id_field("Id of the page, folder or file to copy.") }),
            &["node_id"],
            false,
        ),
        tool(
            "attach_file",
            "Copy a file from this computer into Folio Note and add it as a file block at the end of a page. Give an absolute path. Max 200 MB; folders are refused.",
            json!({
                "page_id": id_field("Page to add the file to."),
                "path": text_field("Absolute path of the local file, e.g. /Users/me/Desktop/report.pdf.")
            }),
            &["page_id", "path"],
            false,
        ),
        tool(
            "read_attachment",
            "Read the content of a file attached to a page (shown in read_page as [📎 name](attachment:<id>)) or of a file item. Images come back as images; PDF, Word (.docx), PowerPoint (.pptx) and spreadsheets (.xlsx, .xls, .ods) as text; text and code files as text. Give page_id and attachment_id (the id after attachment:), or node_id for a file item. Long results end with a line saying how to read the next part.",
            json!({
                "page_id": id_field("Page the attachment is on."),
                "attachment_id": text_field("The id from attachment:<id> in read_page. Must be on that page."),
                "node_id": id_field("Alternative to page_id + attachment_id: id of a file item from list_tree."),
                "start_page": { "type": "integer", "description": "PDF only: first page to read (default 1).", "minimum": 1 },
                "end_page": { "type": "integer", "description": "PDF only: last page to read (default: as many as fit).", "minimum": 1 },
                "picture": { "type": "integer", "description": "Word and PowerPoint only: see the picture that the text marks as [picture N], as an image.", "minimum": 1 },
                "offset": { "type": "integer", "description": "All but PDF and images: character to start from (default 0), as given by the previous part.", "minimum": 0 }
            }),
            &[],
            true,
        ),
    ]
}
