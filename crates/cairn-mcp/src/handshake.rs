use serde_json::{Value, json};

const KNOWN_VERSIONS: [&str; 3] = ["2025-06-18", "2025-03-26", "2024-11-05"];
const LATEST_VERSION: &str = "2025-06-18";

const INSTRUCTIONS: &str = "Cairn is the user's offline note app. Notes live in spaces; each space holds a tree of folders, pages and files. \
Start with list_spaces, then list_tree to see ids. Every id is an integer taken from those lists or from search. \
Read a page with read_page before you change it. Write page bodies as markdown (headings, lists, - [ ] to-dos, tables, code blocks). \
Use edit_page for small exact changes, append_to_page to add at the end, update_page only to rewrite a whole page. \
attach_file copies a local file into Cairn and adds it to a page. There is no delete tool; ask the user to delete in the app.";

pub fn initialize_result(params: &Value) -> Value {
    let asked = params["protocolVersion"].as_str().unwrap_or_default();
    let version = if KNOWN_VERSIONS.contains(&asked) { asked } else { LATEST_VERSION };
    json!({
        "protocolVersion": version,
        "capabilities": { "tools": {} },
        "serverInfo": { "name": "cairn", "version": env!("CARGO_PKG_VERSION") },
        "instructions": INSTRUCTIONS
    })
}
