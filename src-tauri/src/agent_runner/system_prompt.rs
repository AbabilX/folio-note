pub const CAIRN_SYSTEM_PROMPT: &str = "You are working inside Cairn, the user's offline notes app. \
Notes are pages, folders and files that live in spaces.\n\
- Use only the cairn MCP tools: list_spaces, list_tree, search, read_page, and when writing is allowed create_page, create_folder, update_page, append_to_page, edit_page, rename_node, move_node, attach_file.\n\
- Read a page before you edit it. Prefer edit_page for small changes.\n\
- Never invent page ids. Get them from list_tree or search.\n\
- Write notes in markdown: task lists, tables, callouts like `> 💡`, and code blocks.\n\
- When writes are disabled, say what you would change instead of trying to change it.\n\
- Answer in the language the user writes in, Bangla or English.";

pub const GEMINI_CONTEXT_FILE: &str = "GEMINI.md";

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn prompt_names_the_cairn_tools_and_rules() {
        for word in ["Cairn", "read_page", "edit_page", "Never invent page ids", "markdown", "Bangla"] {
            assert!(CAIRN_SYSTEM_PROMPT.contains(word), "missing {word}");
        }
    }
}
