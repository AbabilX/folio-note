use super::{Folio, first_number};
use serde_json::{Value, json};

pub fn tracker(folio: &mut Folio) -> i64 {
    let space = folio.home_space();
    first_number(&folio.ok("create_database", json!({
        "space_id": space,
        "title": "Tracker",
        "fields": [
            {"name": "Priority", "kind": "select", "options": ["Low", "High"]},
            {"name": "Labels", "kind": "multi_select", "options": ["ui", "rust"]},
            {"name": "Points", "kind": "number"},
            {"name": "Shipped", "kind": "checkbox"},
            {"name": "Note", "kind": "text"}
        ]
    })))
}

pub fn row(folio: &mut Folio, database: i64, title: &str, values: Value) -> i64 {
    first_number(&folio.ok("add_database_row", json!({"database_id": database, "title": title, "values": values})))
}

pub fn read(folio: &mut Folio, database: i64) -> String {
    folio.ok("read_database", json!({"database_id": database}))
}

pub fn row_line(text: &str, page: i64) -> String {
    let start = format!("| {page} |");
    text.lines().find(|line| line.starts_with(&start)).unwrap_or_else(|| panic!("no row {page} in {text}")).to_string()
}
