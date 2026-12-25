mod common;

use common::{Folio, first_number};
use serde_json::{Value, json};

fn page(folio: &mut Folio, title: &str, markdown: &str, parent: Value) -> i64 {
    let space = folio.home_space();
    let arguments = json!({"space_id": space, "title": title, "markdown": markdown, "parent_id": parent});
    first_number(&folio.ok("create_page", arguments))
}

fn search(folio: &mut Folio, arguments: Value) -> String {
    folio.ok("search", arguments)
}

#[test]
fn a_question_finds_the_page_under_the_partial_line() {
    let mut folio = Folio::started();
    let cost = page(&mut folio, "Ops", "Server deploy cost was high in March", Value::Null);
    let found = search(&mut folio, json!({"query": "how much was the server deploy cost"}));
    let expected = format!("Partial matches (not every word found):\n[page {cost}] Ops (space 1)");
    assert!(found.contains(&expected), "{found}");
    let exact = search(&mut folio, json!({"query": "server deploy"}));
    assert!(!exact.contains("Partial"), "{exact}");
}

#[test]
fn bangla_words_with_endings_are_found() {
    let mut folio = Folio::started();
    let market = page(&mut folio, "মাস", "বাজারের খরচ অনেক", Value::Null);
    for query in ["বাজার খরচ", "খরচের হিসাব"] {
        let found = search(&mut folio, json!({"query": query}));
        assert!(found.contains(&format!("[page {market}]")), "{found}");
    }
}

#[test]
fn row_values_are_found_and_the_field_is_named() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let database = first_number(&folio.ok("create_database", json!({
        "space_id": space, "title": "Books", "fields": [{"name": "Author", "kind": "text"}]
    })));
    let row = first_number(&folio.ok("add_database_row", json!({
        "database_id": database, "title": "Gitanjali", "values": {"Author": "Rabindranath"}
    })));
    let found = search(&mut folio, json!({"query": "rabindranath", "kind": "row"}));
    let expected = format!("[page {row}] Gitanjali (space 1) in Books\n    Author: Rabindranath");
    assert!(found.contains(&expected), "{found}");
}

#[test]
fn results_show_the_path_and_continue_with_offset() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let folder = first_number(&folio.ok("create_folder", json!({"space_id": space, "title": "Work"})));
    let parent = page(&mut folio, "Plans", "x", json!(folder));
    for number in 0..3 {
        page(&mut folio, &format!("Goal {number}"), "x", json!(parent));
    }
    let first = search(&mut folio, json!({"query": "goal", "limit": 2}));
    assert!(first.contains("Goal 0 (space 1) in Work › Plans"), "{first}");
    assert!(first.ends_with("More results: call search again with offset 2."), "{first}");
    let rest = search(&mut folio, json!({"query": "goal", "limit": 2, "offset": 2}));
    assert!(rest.contains("Goal 2") && !rest.contains("More results"), "{rest}");
    let past = search(&mut folio, json!({"query": "goal", "offset": 50}));
    assert!(past.contains("No matches") && past.contains("offset 50"), "{past}");
}

#[test]
fn a_wrong_kind_is_refused_and_hostile_queries_answer() {
    let mut folio = Folio::started();
    let refused = folio.refused("search", json!({"query": "x", "kind": "note"}));
    assert!(refused.contains("page, folder, file, row"), "{refused}");
    for query in ["\"", "NEAR(a b)", "%_", "a\u{0}b"] {
        search(&mut folio, json!({"query": query}));
    }
    search(&mut folio, json!({"query": "x".repeat(100_000), "offset": i64::MAX, "limit": i64::MAX}));
}
