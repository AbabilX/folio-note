use super::schemas::{id_field, text_field, tool};
use serde_json::{Value, json};

pub fn line_field(description: &str) -> Value {
    json!({ "type": "integer", "minimum": 0, "description": description })
}

pub fn flag(description: &str) -> Value {
    json!({ "type": "boolean", "description": description })
}

pub fn revision_field() -> Value {
    text_field("Optional. The revision from your last read. If the item changed since, nothing is changed and you are told to re-read.")
}

fn target_fields() -> Value {
    json!({
        "page_id": id_field("Page id. Give page_id for a page, or node_id for a page or a .md/.markdown/.txt file."),
        "node_id": id_field("Id of a page or a text file (.md, .markdown, .txt)."),
        "if_revision": revision_field()
    })
}

fn range_reading(id_key: &str, id_help: &str) -> Value {
    json!({
        id_key: id_field(id_help),
        "start_line": line_field("Optional first line to show (1-based)."),
        "end_line": line_field("Optional last line to show."),
        "numbered": flag("Default true: each line starts with its number and a tab, like cat -n. The numbers are not part of the text.")
    })
}

pub fn line_tools() -> Vec<Value> {
    let mut edit = target_fields();
    edit["start_line"] = line_field("First line to replace (1-based, from read_page/read_file).");
    edit["end_line"] = line_field("Last line to replace (inclusive). Leave out for one line.");
    edit["new_markdown"] = text_field("Lines to put there. Empty string deletes the lines.");
    let mut delete = target_fields();
    delete["start_line"] = line_field("First line to delete (1-based).");
    delete["end_line"] = line_field("Last line to delete (inclusive). Leave out for one line.");
    let mut insert = target_fields();
    insert["after_line"] = line_field("Insert after this line; 0 = at the top.");
    insert["markdown"] = text_field("Lines to insert. Start with an empty line to begin a new block instead of joining the one above.");
    vec![
        tool(
            "read_page",
            "Read a page as markdown with line numbers. First line `# Title`, second line `page <id> · lines A-B of N · revision R`, then `     n\\tline`. Read big pages in parts with start_line/end_line (use page_outline to find the part). Keep the revision for if_revision.",
            range_reading("page_id", "Page id from list_tree, search or grep."),
            &["page_id"],
            true,
        ),
        tool(
            "read_file",
            "Read a .md, .markdown or .txt file stored in Folio Note, with line numbers and a revision, like read_page.",
            range_reading("node_id", "File id from list_tree or grep."),
            &["node_id"],
            true,
        ),
        tool(
            "page_outline",
            "List a page's headings with the line range each section covers and how many blocks it holds. Fast way to find where to read or edit in a long page.",
            json!({ "page_id": id_field("Page id.") }),
            &["page_id"],
            true,
        ),
        tool(
            "grep",
            "Search the lines of every page (as markdown), every text file and the values of database rows, like ripgrep. Each hit is `id · kind · title · line N: text`, or `id · row · title · Field: value`, with a total count. Literal and case-insensitive by default. Trashed items are skipped.",
            json!({
                "query": text_field("Text to find (or a regex when regex is true)."),
                "space_id": id_field("Optional: only this space."),
                "regex": flag("Treat query as a regular expression. Default false."),
                "case_sensitive": flag("Default false."),
                "whole_word": flag("Match whole words only. Default false."),
                "limit": { "type": "integer", "minimum": 1, "maximum": 1000, "description": "Most lines to list (default 100)." }
            }),
            &["query"],
            true,
        ),
        tool(
            "edit_lines",
            "Replace lines start_line..end_line of a page or text file with new text. Line numbers come from read_page/read_file. Returns the changed lines with their new numbers and the new revision, so you rarely need to re-read.",
            edit,
            &["start_line", "new_markdown"],
            false,
        ),
        tool(
            "insert_lines",
            "Insert lines after a line of a page or text file (after_line 0 = top). Returns the inserted lines with numbers and the new revision.",
            insert,
            &["after_line", "markdown"],
            false,
        ),
        tool(
            "delete_lines",
            "Delete lines start_line..end_line of a page or text file. Returns the new revision.",
            delete,
            &["start_line"],
            false,
        ),
    ]
}
