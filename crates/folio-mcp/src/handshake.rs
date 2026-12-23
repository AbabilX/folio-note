use serde_json::{Value, json};

const KNOWN_VERSIONS: [&str; 3] = ["2025-06-18", "2025-03-26", "2024-11-05"];
const LATEST_VERSION: &str = "2025-06-18";
const ICON_BASE64: &str = include_str!("../assets/icon-64.png.b64");

const INSTRUCTIONS: &str = "Folio Note is the user's offline note app. Notes live in spaces; each space holds a tree of folders, pages and files (.md/.txt files can be edited as text). \
Never invent ids: take them from list_spaces, list_tree, search or grep. \
Fast path for edits: page_outline to find the section, read_page with start_line/end_line to read only that part (lines come numbered, plus a revision), \
then edit_lines / insert_lines / delete_lines with if_revision set to that revision. Every edit answers with the changed lines, their new numbers and the new revision, so read again only when told the page changed. \
Line numbers are not part of the text. Also: edit_page for exact find/replace (one or several edits, all or nothing), replace_section, set_task, edit_table_cell. \
grep finds exact lines across all pages and text files; search finds titles and pages. Use batch to run up to 50 calls in one request. \
Write page bodies as markdown (headings, lists, - [ ] to-dos, tables, code blocks). Locked pages refuse every change. \
Templates: list_templates, create_from_template ({{date}} {{time}} {{title}} get filled), open_daily_note (today's page in Journal). Overview: list_tasks (to-dos across a space), recent_pages, backlinks. Tables: edit_table_cell, add_table_row/column, delete_table_row/column. Page properties (tags, status, date, url): set_properties, list_tags, find_pages. Databases: create_database, read_database, add_database_row, set_row_values, add/update/delete_database_field, add_database_view. \
@YYYY-MM-DD in text is a date and a to-do with one shows in Tasks. A paragraph holding only [Title](folio://database/<id>) shows a live database in a page. \
Files on a page show as [📎 name](attachment:<id>): read_attachment reads images, PDFs, Word files and text files. Look: set_icon (emoji or hi:Name:color, see list_icons), pin_node/unpin_node (Essentials, max 12), create_space/rename_space, lock_page (agents can lock, never unlock). \
trash_node moves an item to Trash; nothing is ever deleted, the user can restore it for 30 days. \
When you finish work the user should see (a report, table, plan, diagram, summary), call show_preview so Folio Note pops it up; the user can save it.";

fn icon() -> Value {
    json!({ "src": format!("data:image/png;base64,{ICON_BASE64}"), "mimeType": "image/png", "sizes": ["64x64"] })
}

pub fn initialize_result(params: &Value) -> Value {
    let asked = params["protocolVersion"].as_str().unwrap_or_default();
    let version = if KNOWN_VERSIONS.contains(&asked) { asked } else { LATEST_VERSION };
    json!({
        "protocolVersion": version,
        "capabilities": { "tools": {} },
        "serverInfo": { "name": "folio", "title": "Folio Note", "version": env!("CARGO_PKG_VERSION"), "icons": [icon()] },
        "instructions": INSTRUCTIONS
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn server_info_carries_a_png_icon() {
        let result = initialize_result(&json!({ "protocolVersion": "2025-06-18" }));
        let icon = &result["serverInfo"]["icons"][0];
        assert_eq!(icon["mimeType"], "image/png");
        assert_eq!(icon["sizes"][0], "64x64");
        assert!(icon["src"].as_str().unwrap().starts_with("data:image/png;base64,iVBOR"));
    }

    #[test]
    fn instructions_name_the_overview_and_look_tools() {
        let result = initialize_result(&json!({}));
        let text = result["instructions"].as_str().unwrap();
        for tool in ["list_tasks", "backlinks", "recent_pages", "set_icon", "pin_node", "create_space", "add_table_row", "lock_page", "set_properties", "list_tags", "find_pages", "create_database", "read_database", "add_database_row", "set_row_values", "@YYYY-MM-DD", "folio://database/"] {
            assert!(text.contains(tool), "{tool}");
        }
        assert!(text.len() < 3000);
    }

    #[test]
    fn instructions_say_when_to_show_a_preview() {
        let result = initialize_result(&json!({}));
        assert!(result["instructions"].as_str().unwrap().contains("show_preview"));
    }
}
