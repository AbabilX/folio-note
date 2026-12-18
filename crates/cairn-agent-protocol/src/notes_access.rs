use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};

pub const CAIRN_READ_TOOLS: [&str; 7] = ["list_spaces", "list_tree", "search", "grep", "read_page", "read_file", "page_outline"];
pub const CAIRN_WRITE_TOOLS: [&str; 18] = [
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
    "attach_file",
    "trash_node",
    "batch",
];
pub const WRITES_OFF_REASON: &str =
    "Changing notes is turned off in Cairn. Turn on \"Let the agent change my notes\" to allow it.";

#[derive(Clone, Debug, Default)]
pub struct NotesAccess(Arc<AtomicBool>);

impl NotesAccess {
    pub fn new(allow_writes: bool) -> Self {
        Self(Arc::new(AtomicBool::new(allow_writes)))
    }

    pub fn allows_writes(&self) -> bool {
        self.0.load(Ordering::SeqCst)
    }

    pub fn set_allow_writes(&self, allow: bool) {
        self.0.store(allow, Ordering::SeqCst);
    }

    pub fn denial<'a>(&self, names: impl IntoIterator<Item = &'a str>) -> Option<&'static str> {
        if self.allows_writes() {
            return None;
        }
        names.into_iter().find_map(cairn_write_tool).map(|_| WRITES_OFF_REASON)
    }
}

pub fn cairn_tool_name(text: &str) -> Option<&'static str> {
    let all = CAIRN_READ_TOOLS.iter().chain(CAIRN_WRITE_TOOLS.iter());
    all.into_iter().copied().find(|tool| names_cairn_tool(text, tool))
}

pub fn cairn_write_tool(text: &str) -> Option<&'static str> {
    CAIRN_WRITE_TOOLS.iter().copied().find(|tool| names_cairn_tool(text, tool))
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
