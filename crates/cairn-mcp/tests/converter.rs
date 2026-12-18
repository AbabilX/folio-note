mod common;

use common::{Cairn, first_number};
use serde_json::json;

fn page_with(cairn: &mut Cairn, title: &str, markdown: &str) -> i64 {
    let space = cairn.home_space();
    first_number(&cairn.ok("create_page", json!({"space_id": space, "title": title, "markdown": markdown})))
}

#[test]
#[ignore = "needs cairn-markdown"]
fn create_read_update_append() {
    let mut cairn = Cairn::started();
    let page = page_with(&mut cairn, "Notes", "Hello **world**");
    assert_eq!(cairn.ok("read_page", json!({"page_id": page})), "# Notes\n\nHello **world**\n");
    cairn.ok("update_page", json!({"page_id": page, "markdown": "Replaced"}));
    cairn.ok("append_to_page", json!({"page_id": page, "markdown": "- one\n- two"}));
    let text = cairn.ok("read_page", json!({"page_id": page}));
    assert!(text.contains("Replaced") && text.contains("- one") && !text.contains("world"), "{text}");
    let changes = cairn.store().list_agent_changes(page).unwrap();
    assert_eq!(changes[0].tool, "append_to_page");
}

#[test]
#[ignore = "needs cairn-markdown"]
fn edit_page_needs_exactly_one_match() {
    let mut cairn = Cairn::started();
    let page = page_with(&mut cairn, "E", "cat dog\n\ncat bird");
    assert!(cairn.refused("edit_page", json!({"page_id": page, "find": "fish", "replace": "x"})).contains("0 times"));
    assert!(cairn.refused("edit_page", json!({"page_id": page, "find": "cat", "replace": "x"})).contains("2 times"));
    cairn.ok("edit_page", json!({"page_id": page, "find": "cat dog", "replace": "cow dog"}));
    let text = cairn.ok("read_page", json!({"page_id": page}));
    assert!(text.contains("cow dog") && text.contains("cat bird"), "{text}");
}

#[test]
#[ignore = "needs cairn-markdown"]
fn search_finds_body_text_with_snippet() {
    let mut cairn = Cairn::started();
    let page = page_with(&mut cairn, "Trip", "We fly to Sylhet on Friday morning.");
    page_with(&mut cairn, "Other", "Nothing here");
    let found = cairn.ok("search", json!({"query": "sylhet"}));
    assert!(found.contains(&format!("[page {page}] Trip")), "{found}");
    assert!(found.contains("Sylhet on Friday"), "{found}");
    assert!(!found.contains("Other"), "{found}");
    assert!(cairn.ok("search", json!({"query": "type"})).contains("No matches"));
}

#[test]
#[ignore = "needs cairn-markdown"]
fn attached_file_shows_in_markdown() {
    let mut cairn = Cairn::started();
    let page = page_with(&mut cairn, "F", "Intro");
    let source = cairn.data_dir.join("pic.png");
    std::fs::write(&source, b"png bytes").unwrap();
    cairn.ok("attach_file", json!({"page_id": page, "path": source}));
    let text = cairn.ok("read_page", json!({"page_id": page}));
    assert!(text.contains("Intro") && text.contains("pic.png"), "{text}");
}
