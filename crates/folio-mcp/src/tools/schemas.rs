use serde_json::{Value, json};

pub fn tool(name: &str, description: &str, properties: Value, required: &[&str], read_only: bool) -> Value {
    json!({
        "name": name,
        "description": description,
        "inputSchema": {
            "type": "object",
            "properties": properties,
            "required": required
        },
        "annotations": { "readOnlyHint": read_only, "destructiveHint": false }
    })
}

pub fn id_field(description: &str) -> Value {
    json!({ "type": "integer", "description": description })
}

pub fn text_field(description: &str) -> Value {
    json!({ "type": "string", "description": description })
}

pub fn read_tools() -> Vec<Value> {
    vec![
        tool(
            "list_spaces",
            "List the user's spaces (top-level workspaces). Each line is `id  icon name`. Use the id with list_tree, search, create_page and create_folder.",
            json!({}),
            &[],
            true,
        ),
        tool(
            "list_tree",
            "Show every folder, page and file in one space as an indented outline: `- [page 12] Title`, `- [folder 3] Name`, `- [file 7] report.pdf`. Children are indented under their parent. The numbers are the ids every other tool takes.",
            json!({ "space_id": id_field("Space id from list_spaces.") }),
            &["space_id"],
            true,
        ),
        tool(
            "list_trash",
            "List trashed pages, folders and files in a space, newest first. Use restore_node with an id to bring an item back.",
            json!({ "space_id": id_field("Space id from list_spaces.") }),
            &["space_id"],
            true,
        ),
        tool(
            "search",
            "Find pages, folders and files by title or page text (case-insensitive). Pages are ranked best match first: whole words, and the last word as a word start; if nothing matches that way, text inside words is searched. Returns each match with its id, kind, space and a short snippet. To find exact lines (with line numbers) inside pages and text files, use grep instead.",
            json!({
                "query": text_field("Word or phrase to look for."),
                "space_id": id_field("Optional: only search this space."),
                "limit": { "type": "integer", "description": "Most results to return (default 20, max 100).", "minimum": 1, "maximum": 100 }
            }),
            &["query"],
            true,
        ),
    ]
}
