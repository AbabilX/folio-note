use super::schemas::{text_field, tool};
use serde_json::{Value, json};

pub fn preview_tools() -> Vec<Value> {
    vec![tool(
        "show_preview",
        "Show the user your output: Folio Note pops up a window on top that renders the markdown (headings, tables, - [ ] task lists, code blocks, ```mermaid diagrams). Use it after you finish work the user should see: a report, table, plan, diagram or summary. Nothing is saved unless the user presses Save to Folio (they pick the space); Close discards it. Raw HTML is shown as text. Limits: title 200 characters, markdown 1 MB, 5 previews waiting at once.",
        json!({
            "title": text_field("Window title, and the page title if the user saves it."),
            "markdown": text_field("The content as markdown.")
        }),
        &["title", "markdown"],
        true,
    )]
}
