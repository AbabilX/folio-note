use super::schemas::{id_field, text_field, tool};
use serde_json::{Value, json};

fn count_field(description: &str, maximum: i64) -> Value {
    json!({ "type": "integer", "minimum": 1, "maximum": maximum, "description": description })
}

pub fn overview_tools() -> Vec<Value> {
    vec![
        tool(
            "list_tasks",
            "List to-do items (`- [ ]` / `- [x]`) across a space or inside one folder or page tree. Each line gives the page id, title, line number (usable with set_task), text and its @YYYY-MM-DD date. Default: open tasks only. Paged: 50 per call, up to 200.",
            json!({
                "space_id": id_field("Space id from list_spaces."),
                "parent_id": id_field("Optional: only pages inside this folder or page (and the page itself)."),
                "status": text_field("open (default), done or all."),
                "due": text_field("Optional: overdue, today, week (today and the next 7 days) or none (no date)."),
                "today": text_field("Optional: the user's date, YYYY-MM-DD, used by due (UTC when missing)."),
                "limit": count_field("Most tasks to return (default 50, max 200).", 200),
                "offset": { "type": "integer", "minimum": 0, "description": "Skip this many tasks, to read the next page of results." }
            }),
            &["space_id"],
            true,
        ),
        tool(
            "backlinks",
            "List the pages that link to a page (`[text](folio://page/<id>)` links and @ mentions), across all spaces.",
            json!({ "page_id": id_field("Id of the linked-to page."), "limit": count_field("Most pages to return (default 50, max 200).", 200) }),
            &["page_id"],
            true,
        ),
        tool(
            "recent_pages",
            "List recently changed pages and text files, newest first, with the time of the last change in the user's local time and its UTC offset.",
            json!({
                "space_id": id_field("Optional: only this space."),
                "since": text_field("Optional: only changes after this. Use 30m, 24h, 7d, 2026-12-01 or 2026-12-01T09:30:00Z."),
                "limit": count_field("Most items to return (default 20, max 100).", 100)
            }),
            &[],
            true,
        ),
    ]
}
