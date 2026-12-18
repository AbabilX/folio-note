mod common;

use common::{fixture_names, parse, read_fixture};
use folio_markdown::doc_to_markdown;
use serde_json::Value;

fn markdown_after_one_pass(markdown: &str) -> String {
    doc_to_markdown(&parse(markdown))
}

fn assert_stable_after_one_pass(label: &str, markdown: &str) {
    let first = markdown_after_one_pass(markdown);
    let second = markdown_after_one_pass(&first);
    assert_eq!(second, first, "{label}: markdown changed on the second pass");
}

#[test]
fn every_fixture_markdown_is_stable_after_one_pass() {
    for name in fixture_names() {
        assert_stable_after_one_pass(&name, &read_fixture(&name, "md"));
    }
}

#[test]
fn the_mixed_bangla_page_is_one_of_the_fixtures() {
    assert!(fixture_names().contains(&"everything".to_string()));
}

#[test]
fn every_editor_document_survives_markdown_and_back() {
    for name in fixture_names() {
        let editor_doc: Value = serde_json::from_str(&read_fixture(&name, "json")).unwrap();
        let back = parse(&doc_to_markdown(&editor_doc));
        assert_eq!(back, editor_doc, "fixture {name} changed after markdown and back");
    }
}
