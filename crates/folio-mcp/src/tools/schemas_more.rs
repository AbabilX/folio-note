use super::schemas::{id_field, text_field, tool};
use super::schemas_lines::{flag, line_field, revision_field};
use serde_json::{Value, json};

fn edit_page_tool() -> Value {
    tool(
        "edit_page",
        "Exact find-and-replace in a page's markdown or a text file. `find` must match exactly once unless you pass occurrence (1 = first) or replace_all. Pass `edits` to apply several in order: all or nothing.",
        json!({
            "page_id": id_field("Page id (or use node_id)."),
            "node_id": id_field("Id of a page or text file."),
            "find": text_field("Exact text copied from read_page, without the line numbers."),
            "replace": text_field("Text to put in its place. Empty string removes it."),
            "replace_all": flag("Replace every match. Default false."),
            "occurrence": { "type": "integer", "minimum": 1, "description": "Replace only this match (1 = first)." },
            "edits": {
                "type": "array",
                "description": "Instead of find/replace: a list of {find, replace, replace_all?, occurrence?} applied in order.",
                "items": { "type": "object", "properties": { "find": { "type": "string" }, "replace": { "type": "string" } }, "required": ["find", "replace"] }
            },
            "if_revision": revision_field()
        }),
        &[],
        false,
    )
}

fn trash_tool() -> Value {
    let mut trash = tool(
        "trash_node",
        "Move a page, folder or file (with everything inside it) to Folio Note's Trash. Nothing is deleted: the user can restore it for 30 days. Locked pages are refused.",
        json!({ "node_id": id_field("Id of the page, folder or file.") }),
        &["node_id"],
        false,
    );
    trash["annotations"]["destructiveHint"] = json!(true);
    trash
}

pub fn more_tools() -> Vec<Value> {
    vec![
        edit_page_tool(),
        tool(
            "replace_section",
            "Replace everything under a heading, up to the next heading of the same or higher level. The heading itself stays. Match is by heading text, case-insensitive.",
            json!({ "page_id": id_field("Page id."), "heading": text_field("Heading text, e.g. \"Plan\" or \"## Plan\"."), "markdown": text_field("New body for the section."), "if_revision": revision_field() }),
            &["page_id", "heading", "markdown"],
            false,
        ),
        tool(
            "set_task",
            "Tick or untick a to-do item (`- [ ]` / `- [x]`) on a given line.",
            json!({ "page_id": id_field("Page id (or node_id for a text file)."), "node_id": id_field("Id of a page or text file."), "line": line_field("Line number of the task item."), "checked": flag("true to tick, false to untick."), "if_revision": revision_field() }),
            &["line", "checked"],
            false,
        ),
        tool(
            "edit_table_cell",
            "Set the text of one table cell. table_index, row and column count from 1; row 1 is the header row. Text is one line of inline markdown.",
            json!({ "page_id": id_field("Page id."), "table_index": line_field("1 = first table on the page."), "row": line_field("Row, 1 = header row."), "column": line_field("Column, 1 = first."), "text": text_field("New cell text."), "if_revision": revision_field() }),
            &["page_id", "table_index", "row", "column", "text"],
            false,
        ),
        tool(
            "create_file",
            "Create a new text file (.md, .markdown or .txt, max 5 MB) in a space, optionally inside a folder or page. Returns its id.",
            json!({ "space_id": id_field("Space id."), "parent_id": id_field("Optional folder or page to put it in."), "name": text_field("File name ending in .md, .markdown or .txt."), "content": text_field("The file's text.") }),
            &["space_id", "name"],
            false,
        ),
        tool(
            "write_file",
            "Replace the whole text of a .md, .markdown or .txt file. The old version is kept in Folio Note's file store. Only for brand-new content or a full rewrite the user asked for; to change part of a file use edit_lines, insert_lines or delete_lines with node_id.",
            json!({ "node_id": id_field("File id."), "content": text_field("New text."), "if_revision": revision_field() }),
            &["node_id", "content"],
            false,
        ),
        trash_tool(),
        tool(
            "restore_node",
            "Restore a trashed page, folder or file (and items trashed with it) from Folio Note's Trash back to its space.",
            json!({ "node_id": id_field("Id of the trashed item from list_trash.") }),
            &["node_id"],
            false,
        ),
        tool(
            "batch",
            "Run up to 50 tool calls in one request, in order. Stops at the first error unless continue_on_error is true. Each result is headed `### n. tool`. Use atomic true when the calls only make sense together: if one fails, none is saved.",
            json!({
                "calls": { "type": "array", "maxItems": 50, "items": { "type": "object", "properties": { "tool": { "type": "string" }, "arguments": { "type": "object" } }, "required": ["tool"] } },
                "continue_on_error": flag("Keep going after a failed call. Default false."),
                "atomic": flag("All or nothing. Not with continue_on_error. Default false.")
            }),
            &["calls"],
            false,
        ),
    ]
}
