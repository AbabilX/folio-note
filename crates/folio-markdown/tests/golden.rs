mod common;

use common::{fixture_names, parse, read_fixture};
use serde_json::Value;

#[test]
fn every_fixture_has_a_golden_json() {
    assert!(fixture_names().len() >= 15);
}

#[test]
fn markdown_to_doc_matches_the_editor_library() {
    for name in fixture_names() {
        let expected: Value = serde_json::from_str(&read_fixture(&name, "json")).unwrap();
        let actual = parse(&read_fixture(&name, "md"));
        assert_eq!(actual, expected, "fixture {name}:\n{}", serde_json::to_string_pretty(&actual).unwrap());
    }
}
