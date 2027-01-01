use serde_json::Value;

pub const FOLIO_READ_TOOLS: [&str; 19] = [
    "list_spaces",
    "list_tree",
    "list_trash",
    "search",
    "grep",
    "read_page",
    "read_file",
    "page_outline",
    "list_tags",
    "find_pages",
    "read_attachment",
    "list_icons",
    "list_essentials",
    "list_tasks",
    "backlinks",
    "recent_pages",
    "list_templates",
    "show_preview",
    "read_database",
];
pub const FOLIO_WRITE_TOOLS: [&str; 42] = [
    "create_page",
    "create_folder",
    "create_file",
    "write_file",
    "update_page",
    "append_to_page",
    "edit_page",
    "edit_lines",
    "insert_lines",
    "delete_lines",
    "replace_section",
    "set_task",
    "edit_table_cell",
    "rename_node",
    "move_node",
    "duplicate_node",
    "attach_file",
    "trash_node",
    "restore_node",
    "set_properties",
    "create_space",
    "rename_space",
    "set_icon",
    "pin_node",
    "unpin_node",
    "lock_page",
    "add_table_row",
    "delete_table_row",
    "add_table_column",
    "delete_table_column",
    "create_from_template",
    "open_daily_note",
    "batch",
    "create_database",
    "add_database_row",
    "set_row_values",
    "add_database_field",
    "update_database_field",
    "delete_database_field",
    "add_database_view",
    "draw_picture",
    "make_pdf",
];
const PROMPT_ALWAYS_TOOLS: [&str; 2] = ["attach_file", "delete_database_field"];
pub const NOTES_SERVER_NAMES: [&str; 2] = ["folio", "cairn"];

pub fn is_notes_server(name: &str) -> bool {
    NOTES_SERVER_NAMES.contains(&name)
}

pub fn folio_tool_name(text: &str) -> Option<&'static str> {
    folio_write_tool(text).or_else(|| FOLIO_READ_TOOLS.iter().copied().find(|tool| names_folio_tool(text, tool)))
}

pub fn folio_write_tool(text: &str) -> Option<&'static str> {
    FOLIO_WRITE_TOOLS.iter().copied().find(|tool| names_folio_tool(text, tool))
}

fn is_auto_safe_single(tool: &str) -> bool {
    if FOLIO_READ_TOOLS.contains(&tool) {
        return true;
    }
    FOLIO_WRITE_TOOLS.contains(&tool) && !PROMPT_ALWAYS_TOOLS.contains(&tool) && tool != "batch"
}

pub fn is_auto_safe_folio_call(tool: Option<&str>, input: Option<&Value>) -> bool {
    let Some(name) = tool else {
        return false;
    };
    if name != "batch" {
        return is_auto_safe_single(name);
    }
    let Some(calls) = input.and_then(|value| value.get("calls")).and_then(Value::as_array) else {
        return false;
    };
    !calls.is_empty() && calls.iter().all(|entry| entry["tool"].as_str().is_some_and(is_auto_safe_single))
}

fn names_folio_tool(text: &str, tool: &str) -> bool {
    let text = text.trim();
    if text == tool {
        return true;
    }
    let lower = text.to_ascii_lowercase();
    NOTES_SERVER_NAMES.iter().any(|server| contains_name(&lower, server)) && contains_word(&lower, tool)
}

fn contains_name(text: &str, name: &str) -> bool {
    text.match_indices(name).any(|(start, _)| {
        let before = text[..start].chars().next_back();
        let after = text[start + name.len()..].chars().next();
        before.is_none_or(|c| !c.is_ascii_alphanumeric()) && after.is_none_or(|c| !c.is_ascii_alphanumeric())
    })
}

fn contains_word(text: &str, word: &str) -> bool {
    text.match_indices(word).any(|(start, _)| {
        let before = text[..start].chars().next_back();
        let after = text[start + word.len()..].chars().next();
        before.is_none_or(|c| !c.is_ascii_alphanumeric()) && after.is_none_or(|c| !c.is_ascii_alphanumeric() && c != '_')
    })
}
