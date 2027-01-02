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
        "annotations": { "readOnlyHint": read_only, "destructiveHint": false, "openWorldHint": false }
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
            "Find pages, folders, files and database rows by title, page text and row values (case-insensitive), best match first. Looser matches on only some words come under a `Partial matches` line. Each result shows id, kind, space, parent path and a snippet or the matched field. For exact lines with line numbers use grep; to filter one database use read_database where.",
            json!({
                "query": text_field("Word or phrase to look for."),
                "space_id": id_field("Optional: only search this space."),
                "limit": { "type": "integer", "description": "Most results to return (default 20, max 100).", "minimum": 1, "maximum": 100 },
                "offset": { "type": "integer", "description": "Skip this many results.", "minimum": 0 },
                "kind": { "type": "string", "enum": ["page", "folder", "file", "row"], "description": "Optional: only this kind. row is a database row." }
            }),
            &["query"],
            true,
        ),
    ]
}
