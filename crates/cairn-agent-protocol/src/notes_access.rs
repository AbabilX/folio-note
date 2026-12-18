use serde_json::Value;

pub const CAIRN_READ_TOOLS: [&str; 8] = [
    "list_spaces",
    "list_tree",
    "list_trash",
    "search",
    "grep",
    "read_page",
    "read_file",
    "page_outline",
];
pub const CAIRN_WRITE_TOOLS: [&str; 20] = [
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
    "batch",
];
const PROMPT_ALWAYS_TOOLS: [&str; 1] = ["attach_file"];

pub fn cairn_tool_name(text: &str) -> Option<&'static str> {
    let all = CAIRN_READ_TOOLS.iter().chain(CAIRN_WRITE_TOOLS.iter());
    all.into_iter().copied().find(|tool| names_cairn_tool(text, tool))
}

pub fn cairn_write_tool(text: &str) -> Option<&'static str> {
    CAIRN_WRITE_TOOLS.iter().copied().find(|tool| names_cairn_tool(text, tool))
}

fn is_auto_safe_single(tool: &str) -> bool {
    if CAIRN_READ_TOOLS.contains(&tool) {
        return true;
    }
    CAIRN_WRITE_TOOLS.contains(&tool) && !PROMPT_ALWAYS_TOOLS.contains(&tool) && tool != "batch"
}

pub fn is_auto_safe_cairn_call(tool: Option<&str>, input: Option<&Value>) -> bool {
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

fn names_cairn_tool(text: &str, tool: &str) -> bool {
    let text = text.trim();
    if text == tool {
        return true;
    }
    let lower = text.to_ascii_lowercase();
    lower.contains("cairn") && contains_word(&lower, tool)
}

fn contains_word(text: &str, word: &str) -> bool {
    text.match_indices(word).any(|(start, _)| {
        let before = text[..start].chars().next_back();
        let after = text[start + word.len()..].chars().next();
        before.is_none_or(|c| !c.is_ascii_alphanumeric()) && after.is_none_or(|c| !c.is_ascii_alphanumeric() && c != '_')
    })
}
