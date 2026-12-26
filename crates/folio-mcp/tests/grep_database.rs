mod common;

use common::Folio;
use common::databases::{row, tracker};
use serde_json::json;

#[test]
fn grep_finds_row_values_with_the_field_that_holds_them() {
    let mut folio = Folio::started();
    let database = tracker(&mut folio);
    let id = row(&mut folio, database, "রহিমের কাজ", json!({"Priority": "High", "Labels": ["ui", "rust"], "Points": 12, "Note": "ঢাকায় পাঠাও | today", "Tags": ["Urgent"], "Date": "2026-12-26", "Link": "https://example.com/a"}));
    row(&mut folio, database, "Other", json!({"Points": 120}));
    for (query, shown) in [("high", "Priority: High"), ("rust", "Labels: ui, rust"), ("ঢাকায়", "Note: ঢাকায় পাঠাও | today"), ("urgent", "Tags: Urgent"), ("2026-12", "Date: 2026-12-26"), ("example.com", "Link: https://example.com/a")] {
        let found = folio.ok("grep", json!({"query": query}));
        assert!(found.starts_with("1 match in 1 item"), "{found}");
        assert!(found.contains(&format!("\n{id} · row · রহিমের কাজ · {shown}")), "{found}");
    }
}

#[test]
fn grep_options_work_on_values_too() {
    let mut folio = Folio::started();
    let database = tracker(&mut folio);
    let id = row(&mut folio, database, "A", json!({"Points": 12, "Note": "Alpha"}));
    row(&mut folio, database, "B", json!({"Points": 120, "Note": "alphabet"}));
    let exact = folio.ok("grep", json!({"query": "^12$", "regex": true}));
    assert!(exact.starts_with("1 match in 1 item") && exact.contains(&format!("\n{id} · row · A · Points: 12")), "{exact}");
    assert!(folio.ok("grep", json!({"query": "alpha", "whole_word": true})).starts_with("1 match in 1 item"));
    assert!(folio.ok("grep", json!({"query": "Alpha", "case_sensitive": true})).starts_with("1 match in 1 item"));
    let limited = folio.ok("grep", json!({"query": "alpha", "limit": 1}));
    assert!(limited.starts_with("2 matches in 2 items for \"alpha\" (showing the first 1)"), "{limited}");
    assert!(folio.ok("grep", json!({"query": "Points"})).starts_with("0 matches"));
}

#[test]
fn text_and_values_of_one_row_count_as_one_item() {
    let mut folio = Folio::started();
    let database = tracker(&mut folio);
    let id = folio.ok("add_database_row", json!({"database_id": database, "title": "R", "values": {"Note": "mango"}, "markdown": "a mango a day"}));
    let id = common::first_number(&id);
    let found = folio.ok("grep", json!({"query": "mango"}));
    assert!(found.starts_with("2 matches in 1 item"), "{found}");
    assert!(found.contains(&format!("{id} · page · R · line 1: a mango a day\n{id} · row · R · Note: mango")), "{found}");
}

#[test]
fn trashed_rows_and_other_spaces_are_left_out() {
    let mut folio = Folio::started();
    let database = tracker(&mut folio);
    let id = row(&mut folio, database, "R", json!({"Note": "mango"}));
    let other = common::first_number(&folio.ok("create_space", json!({"name": "Other"})));
    assert!(folio.ok("grep", json!({"query": "mango", "space_id": other})).starts_with("0 matches"));
    folio.ok("trash_node", json!({"node_id": id}));
    assert!(folio.ok("grep", json!({"query": "mango"})).starts_with("0 matches"));
    folio.ok("restore_node", json!({"node_id": id}));
    folio.ok("trash_node", json!({"node_id": database}));
    assert!(folio.ok("grep", json!({"query": "mango"})).starts_with("0 matches"));
}
