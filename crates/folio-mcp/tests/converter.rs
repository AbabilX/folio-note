mod common;

use common::{Folio, first_number};
use serde_json::json;

fn page_with(folio: &mut Folio, title: &str, markdown: &str) -> i64 {
    let space = folio.home_space();
    first_number(&folio.ok("create_page", json!({"space_id": space, "title": title, "markdown": markdown})))
}

#[test]
fn create_read_update_append() {
    let mut folio = Folio::started();
    let page = page_with(&mut folio, "Notes", "Hello **world**");
    assert!(folio.ok("read_page", json!({"page_id": page})).ends_with("     1\tHello **world**\n"));
    folio.ok("update_page", json!({"page_id": page, "markdown": "Replaced"}));
    folio.ok("append_to_page", json!({"page_id": page, "markdown": "- one\n- two"}));
    let text = folio.ok("read_page", json!({"page_id": page}));
    assert!(text.contains("Replaced") && text.contains("- one") && !text.contains("world"), "{text}");
    let changes = folio.store().list_agent_changes(page).unwrap();
    assert_eq!(changes[0].tool, "append_to_page");
}

#[test]
fn edit_page_needs_exactly_one_match() {
    let mut folio = Folio::started();
    let page = page_with(&mut folio, "E", "cat dog\n\ncat bird");
    assert!(folio.refused("edit_page", json!({"page_id": page, "find": "fish", "replace": "x"})).contains("0 times"));
    assert!(folio.refused("edit_page", json!({"page_id": page, "find": "cat", "replace": "x"})).contains("2 times"));
    folio.ok("edit_page", json!({"page_id": page, "find": "cat dog", "replace": "cow dog"}));
    let text = folio.ok("read_page", json!({"page_id": page}));
    assert!(text.contains("cow dog") && text.contains("cat bird"), "{text}");
}

#[test]
fn search_finds_body_text_with_snippet() {
    let mut folio = Folio::started();
    let page = page_with(&mut folio, "Trip", "We fly to Sylhet on Friday morning.");
    page_with(&mut folio, "Other", "Nothing here");
    let found = folio.ok("search", json!({"query": "sylhet"}));
    assert!(found.contains(&format!("[page {page}] Trip")), "{found}");
    assert!(found.contains("Sylhet on Friday"), "{found}");
    assert!(!found.contains("Other"), "{found}");
    assert!(folio.ok("search", json!({"query": "type"})).contains("No matches"));
}

#[test]
fn search_ranks_pages_and_still_finds_folders_and_word_parts() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let page = page_with(&mut folio, "গান", "আমার সোনার বাংলা, আমি তোমায় ভালোবাসি।");
    let folder = first_number(&folio.ok("create_folder", json!({"space_id": space, "title": "সোনার ফসল"})));
    let found = folio.ok("search", json!({"query": "সোনার"}));
    assert!(found.contains(&format!("[page {page}] গান")), "{found}");
    assert!(found.contains(&format!("[folder {folder}]")), "{found}");
    assert!(found.contains("আমার সোনার বাংলা"), "{found}");
    assert!(!found.contains('\u{1}'), "{found}");
    let inside_word = folio.ok("search", json!({"query": "োবাস"}));
    assert!(inside_word.contains(&format!("[page {page}]")), "{inside_word}");
    let titled = page_with(&mut folio, "Budget", "numbers");
    let mentioned = page_with(&mut folio, "Notes", "a long note that mentions the budget once");
    let ranked = folio.ok("search", json!({"query": "budget"}));
    let title_at = ranked.find(&format!("[page {titled}]")).unwrap();
    let body_at = ranked.find(&format!("[page {mentioned}]")).unwrap();
    assert!(title_at < body_at, "{ranked}");
}

#[test]
fn attached_file_shows_in_markdown() {
    let mut folio = Folio::started();
    let page = page_with(&mut folio, "F", "Intro");
    let source = folio.data_dir.join("pic.png");
    std::fs::write(&source, b"png bytes").unwrap();
    folio.ok("attach_file", json!({"page_id": page, "path": source}));
    let text = folio.ok("read_page", json!({"page_id": page}));
    assert!(text.contains("Intro") && text.contains("pic.png"), "{text}");
}
