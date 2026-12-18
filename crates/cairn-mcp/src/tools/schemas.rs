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
            "search",
            "Find pages, folders and files whose title or page text contains the query (case-insensitive). Returns each match with its id, kind, space and a short snippet. Use it to find a page before read_page.",
            json!({
                "query": text_field("Word or phrase to look for."),
                "space_id": id_field("Optional: only search this space."),
                "limit": { "type": "integer", "description": "Most results to return (default 20, max 100).", "minimum": 1, "maximum": 100 }
            }),
            &["query"],
            true,
        ),
        tool(
            "read_page",
            "Read one page as markdown: `# Title`, a blank line, then the body. Always read a page before editing it; edit_page needs text copied exactly from here (without the title line).",
            json!({ "page_id": id_field("Page id from list_tree or search.") }),
            &["page_id"],
            true,
        ),
    ]
}
