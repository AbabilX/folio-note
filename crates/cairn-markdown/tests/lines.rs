mod common;

use cairn_markdown::{block_lines, doc_to_markdown, replace_lines};
use common::{find_test_attachment, fixture_names, parse, read_fixture};
use serde_json::{Value, json};

fn lines_of(markdown: &str) -> Vec<String> {
    markdown.trim_end_matches('\n').split('\n').map(String::from).collect()
}

fn edit(doc: &Value, start: usize, remove: usize, new_lines: &[&str]) -> Value {
    let owned: Vec<String> = new_lines.iter().map(|line| line.to_string()).collect();
    replace_lines(doc, start, remove, &owned, &find_test_attachment).doc
}

fn big_page() -> String {
    let mut all = String::new();
    for name in fixture_names() {
        all.push_str(&read_fixture(&name, "md"));
        all.push_str("\n\nParagraph after ");
        all.push_str(&name);
        all.push_str(".\n\n");
    }
    all.repeat(5)
}

#[test]
fn block_lines_cover_every_rendered_line() {
    let doc = parse("# Title\n\nOne\ntwo\n\n- a\n- b\n\n| x | y |\n|---|---|\n| 1 | 2 |");
    let spans = block_lines(&doc);
    let found: Vec<(usize, usize, usize)> = spans.iter().map(|s| (s.block, s.first_line, s.line_count)).collect();
    assert_eq!(found, vec![(0, 0, 1), (1, 2, 2), (2, 5, 2), (3, 8, 3)]);
}

#[test]
fn empty_doc_has_no_lines() {
    assert!(block_lines(&json!({"type": "doc", "content": []})).is_empty());
    assert!(block_lines(&parse("")).is_empty());
}

#[test]
fn editing_one_line_keeps_every_other_line_and_block() {
    let doc = parse(&big_page());
    let before = lines_of(&doc_to_markdown(&doc));
    let target = before.iter().position(|line| line == "Paragraph after headings.").unwrap();
    let edited = edit(&doc, target, 1, &["Changed **line** বাংলা."]);
    let after = lines_of(&doc_to_markdown(&edited));
    assert_eq!(after.len(), before.len());
    for (index, (old, new)) in before.iter().zip(after.iter()).enumerate() {
        if index != target {
            assert_eq!(old, new, "line {index} changed");
        }
    }
    assert_eq!(after[target], "Changed **line** বাংলা.");
    let changed: Vec<usize> = (0..doc["content"].as_array().unwrap().len())
        .filter(|index| doc["content"][index] != edited["content"][index])
        .collect();
    assert_eq!(changed.len(), 1);
}

#[test]
fn untouched_blocks_keep_attributes_markdown_cannot_hold() {
    let mut doc = parse("First\n\nSecond\n\n[📎 report.pdf](attachment:abc123)");
    doc["content"][0]["attrs"] = json!({"textAlign": "center"});
    doc["content"][2]["attrs"]["width"] = json!(320);
    let edited = edit(&doc, 2, 1, &["Second changed"]);
    assert_eq!(edited["content"][0], doc["content"][0]);
    assert_eq!(edited["content"][2], doc["content"][2]);
    assert_eq!(edited["content"][1]["content"][0]["text"], "Second changed");
}

#[test]
fn deleting_lines_removes_blocks() {
    let doc = parse("A\n\nB\n\nC");
    assert_eq!(doc_to_markdown(&edit(&doc, 2, 1, &[])), "A\n\nC\n");
    assert_eq!(doc_to_markdown(&edit(&doc, 0, 5, &[])), "");
}

#[test]
fn inserting_between_blocks_adds_blocks() {
    let doc = parse("A\n\nC");
    assert_eq!(doc_to_markdown(&edit(&doc, 1, 0, &["", "B"])), "A\n\nB\n\nC\n");
    assert_eq!(doc_to_markdown(&edit(&doc, 0, 0, &["# Top", ""])), "# Top\n\nA\n\nC\n");
    assert_eq!(doc_to_markdown(&edit(&doc, 3, 0, &["", "D"])), "A\n\nC\n\nD\n");
}

#[test]
fn inserting_a_list_item_joins_the_list() {
    let doc = parse("- a\n- b\n\nAfter");
    let edited = edit(&doc, 1, 0, &["- between"]);
    assert_eq!(doc_to_markdown(&edited), "- a\n- between\n- b\n\nAfter\n");
}

#[test]
fn reports_where_the_new_blocks_are() {
    let doc = parse("A\n\nB\n\nC");
    let owned = vec!["X".to_string(), String::new(), "Y".to_string()];
    let result = replace_lines(&doc, 2, 1, &owned, &find_test_attachment);
    assert_eq!((result.first_block, result.block_count), (1, 2));
}
