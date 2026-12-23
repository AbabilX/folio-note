use super::schemas::{id_field, text_field, tool};
use serde_json::{Value, json};

fn set_properties_tool() -> Value {
    tool(
        "set_properties",
        "Set a page's tags, status, date or url. Give at least one; a field left out stays as it is, and [], \"\" or null clears it. All or nothing. Pages only; locked pages are refused.",
        json!({
            "page_id": id_field("Page id."),
            "tags": { "type": "array", "items": { "type": "string" }, "description": "The page's whole new tag list (it replaces the old one): at most 20 tags of 1-40 characters, no commas." },
            "status": text_field("todo, doing, done, or \"\" to clear."),
            "date": text_field("YYYY-MM-DD, or \"\" to clear."),
            "url": text_field("An http or https link, or \"\" to clear.")
        }),
        &["page_id"],
        false,
    )
}

pub fn property_tools() -> Vec<Value> {
    vec![
        set_properties_tool(),
        tool(
            "list_tags",
            "List the tags in use with how many pages have each, most used first.",
            json!({ "space_id": id_field("Optional: only this space.") }),
            &[],
            true,
        ),
        tool(
            "find_pages",
            "List pages by tag and/or status, newest edited first. With no filter, lists all pages.",
            json!({
                "tag": text_field("Optional: one tag; letter case does not matter."),
                "status": text_field("Optional: todo, doing or done."),
                "space_id": id_field("Optional: only this space."),
                "limit": { "type": "integer", "minimum": 1, "maximum": 200, "description": "Most pages to return (default 50, max 200)." }
            }),
            &[],
            true,
        ),
    ]
}
