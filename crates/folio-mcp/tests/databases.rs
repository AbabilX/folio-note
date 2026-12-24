mod common;

use common::databases::{read, row, row_line, tracker};
use common::{Folio, first_number};
use serde_json::json;

#[test]
fn a_full_round_trip_reads_back_what_was_written() {
    let mut folio = Folio::started();
    let database = tracker(&mut folio);
    let page = first_number(&folio.ok("add_database_row", json!({
        "database_id": database,
        "title": "Ship বাংলা",
        "markdown": "- [ ] test @2026-12-30",
        "values": {"priority": "high", "Labels": ["rust", "ui"], "Points": 12.5, "Shipped": true, "Note": "a | b\nc \\ d",
                   "Status": "doing", "Date": "2026-12-30", "Tags": ["work"], "Link": "https://example.com/x"}
    })));
    let text = read(&mut folio, database);
    assert!(text.starts_with(&format!("Database {database} \"Tracker\" · 1 row")), "{text}");
    assert!(text.contains("- Priority (select: Low, High)"), "{text}");
    assert!(text.contains("- Table (table)"), "{text}");
    assert!(text.contains("| page | Title | Priority | Labels | Points | Shipped | Note | Status | Date | Tags | Link |"), "{text}");
    assert_eq!(
        row_line(&text, page),
        format!("| {page} | Ship বাংলা | High | rust, ui | 12.5 | yes | a \\| b\\nc \\\\ d | doing | 2026-12-30 | work | https://example.com/x |")
    );
    assert!(folio.ok("read_page", json!({"page_id": page})).contains("- [ ] test @2026-12-30"));
}

#[test]
fn set_row_values_changes_only_what_is_given_and_null_clears() {
    let mut folio = Folio::started();
    let database = tracker(&mut folio);
    let page = row(&mut folio, database, "One", json!({"Priority": "Low", "Points": "007", "Status": "todo"}));
    let reply = folio.ok("set_row_values", json!({"page_id": page, "values": {"Points": null, "Status": "done"}}));
    assert!(reply.contains("Points") && reply.contains("Status"), "{reply}");
    let line = row_line(&read(&mut folio, database), page);
    assert_eq!(line, format!("| {page} | One | Low |  |  |  |  | done |"));
    assert!(folio.ok("set_row_values", json!({"page_id": page, "values": {"Status": "done"}})).starts_with("No change"));
}

#[test]
fn a_missing_option_is_created_and_reused_without_letter_case() {
    let mut folio = Folio::started();
    let database = tracker(&mut folio);
    let reply = folio.ok("add_database_row", json!({"database_id": database, "title": "A", "values": {"Priority": "Urgent", "Labels": "ops"}}));
    assert!(reply.contains("New option") && reply.contains("Urgent") && reply.contains("ops"), "{reply}");
    row(&mut folio, database, "B", json!({"Priority": "urgent", "Labels": ["OPS", "ops"]}));
    let text = read(&mut folio, database);
    assert!(text.contains("- Priority (select: Low, High, Urgent)"), "{text}");
    assert!(text.contains("- Labels (multi_select: ui, rust, ops)"), "{text}");
}

#[test]
fn views_are_the_ones_asked_for_with_their_grouping() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let database = first_number(&folio.ok("create_database", json!({
        "space_id": space, "title": "Plan",
        "fields": [{"name": "Stage", "kind": "select", "options": ["a"]}, {"name": "Due", "kind": "date"}],
        "views": [{"kind": "board", "group_by": "stage"}, {"kind": "calendar", "name": "When", "group_by": "Due"}]
    })));
    let text = read(&mut folio, database);
    assert!(text.contains("- Board (board, grouped by Stage)"), "{text}");
    assert!(text.contains("- When (calendar, dated by Due)"), "{text}");
    assert!(!text.contains("(table"), "{text}");
    let views = folio.store().get_database(database).unwrap().views;
    let stage = folio.store().get_database(database).unwrap().fields[0].id;
    assert_eq!(views[0].config, format!("{{\"group\":\"f:{stage}\"}}"));
    folio.ok("add_database_view", json!({"database_id": database, "kind": "list", "group_by": "Status"}));
    assert!(read(&mut folio, database).contains("- List (list, grouped by Status)"));
    let refused = folio.refused("add_database_view", json!({"database_id": database, "kind": "board", "group_by": "Due"}));
    assert!(refused.contains("Due"), "{refused}");
}

#[test]
fn fields_can_be_added_renamed_and_deleted_and_options_edited() {
    let mut folio = Folio::started();
    let database = tracker(&mut folio);
    let page = row(&mut folio, database, "One", json!({"Priority": "High", "Labels": ["ui", "rust"]}));
    folio.ok("add_database_field", json!({"database_id": database, "name": "Owner", "kind": "text"}));
    folio.ok("update_database_field", json!({
        "database_id": database, "field": "labels", "new_name": "Areas",
        "add_options": ["docs"], "rename_options": [{"from": "ui", "to": "web"}], "remove_options": ["rust"]
    }));
    let text = read(&mut folio, database);
    assert!(text.contains("- Areas (multi_select: web, docs)"), "{text}");
    assert!(row_line(&text, page).contains("| High | web |  |"), "the removed option must not come back as the new one: {text}");
    folio.ok("delete_database_field", json!({"database_id": database, "field": "Priority"}));
    let text = read(&mut folio, database);
    assert!(!text.contains("Priority"), "{text}");
    let tools: Vec<String> = folio.store().list_agent_changes(database).unwrap().into_iter().map(|change| change.tool).collect();
    for tool in ["create_database", "add_database_field", "update_database_field", "delete_database_field"] {
        assert!(tools.iter().any(|recorded| recorded == tool), "{tool} in {tools:?}");
    }
    let deleted = folio.store().list_agent_changes(database).unwrap().into_iter().find(|change| change.tool == "delete_database_field").unwrap();
    assert!(deleted.before.contains("Priority") && deleted.before.contains("High"), "{}", deleted.before);
}

#[test]
fn removing_an_option_records_the_values_it_takes_away() {
    let mut folio = Folio::started();
    let database = tracker(&mut folio);
    let page = row(&mut folio, database, "One", json!({"Priority": "High"}));
    let high = folio.store().get_database(database).unwrap().rows[0].values.values().next().unwrap().clone();
    folio.ok("update_database_field", json!({"database_id": database, "field": "Priority", "remove_options": ["High"]}));
    let changes = folio.store().list_agent_changes(database).unwrap();
    let lost = format!("\"values\":{{\"{page}\":\"{high}\"}}");
    assert!(changes.iter().any(|change| change.tool == "update_database_field" && change.before.contains(&lost)), "{changes:?}");
}

#[test]
fn row_changes_are_recorded() {
    let mut folio = Folio::started();
    let database = tracker(&mut folio);
    let page = row(&mut folio, database, "One", json!({}));
    folio.ok("set_row_values", json!({"page_id": page, "values": {"Points": 3}}));
    let changes = folio.store().list_agent_changes(page).unwrap();
    assert_eq!(changes[0].tool, "set_row_values");
    assert!(!changes[0].before.contains("\"Points\"") && changes[0].after.contains("\"Points\":\"3\""), "{changes:?}");
    assert_eq!(changes[1].tool, "add_database_row");
}

#[test]
fn rows_are_paged() {
    let mut folio = Folio::started();
    let database = tracker(&mut folio);
    let pages: Vec<i64> = ["a", "b", "c"].into_iter().map(|title| row(&mut folio, database, title, json!({}))).collect();
    let text = folio.ok("read_database", json!({"database_id": database, "limit": 2}));
    assert!(text.contains("Rows 1-2 of 3") && !text.contains(&format!("| {} |", pages[2])), "{text}");
    let next = folio.ok("read_database", json!({"database_id": database, "limit": 2, "offset": 2}));
    assert!(next.contains("Rows 3-3 of 3") && next.contains(&format!("| {} |", pages[2])), "{next}");
    assert!(folio.ok("read_database", json!({"database_id": database, "offset": 9})).contains("past the last row"));
}
