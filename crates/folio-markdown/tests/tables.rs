mod common;

use common::parse;
use folio_markdown::doc_to_markdown;
use serde_json::{Value, json};

fn paragraph(text: &str) -> Value {
    json!({"type": "paragraph", "content": [{"type": "text", "text": text}]})
}

fn cell(blocks: Vec<Value>) -> Value {
    json!({"type": "tableCell", "content": blocks})
}

fn header(text: &str) -> Value {
    json!({"type": "tableHeader", "content": [paragraph(text)]})
}

fn table(rows: Vec<Vec<Value>>) -> Value {
    let rows: Vec<Value> = rows.into_iter().map(|cells| json!({"type": "tableRow", "content": cells})).collect();
    json!({"type": "doc", "content": [{"type": "table", "content": rows}]})
}

fn round_trip(markdown: &str) -> String {
    doc_to_markdown(&parse(markdown))
}

#[test]
fn header_row_and_empty_cells_survive() {
    let source = "| a | b |\n| --- | --- |\n|  |  |\n| x |  |\n";
    assert_eq!(round_trip(source), source);
}

#[test]
fn pipes_inside_cells_survive() {
    let source = "| a | b |\n| --- | --- |\n| x \\| y | `a\\|b` |\n";
    assert_eq!(round_trip(source), source);
}

#[test]
fn inline_marks_and_links_in_cells_survive() {
    let source = "| **bold** | *it* ~~gone~~ |\n| --- | --- |\n| [link](https://example.com) | `code` |\n";
    assert_eq!(round_trip(source), source);
}

#[test]
fn alignment_survives() {
    let source = "| a | b | c |\n| :--- | :---: | ---: |\n| 1 | 2 | 3 |\n";
    assert_eq!(round_trip(source), source);
}

#[test]
fn a_short_row_is_padded_to_the_table_width() {
    assert_eq!(round_trip("| a | b |\n| --- | --- |\n| 1 |\n"), "| a | b |\n| --- | --- |\n| 1 |  |\n");
}

#[test]
fn a_page_with_text_around_a_table_keeps_it_separate() {
    let written = round_trip("before\n\n| a |\n| --- |\n| 1 |\n\nafter\n");
    assert_eq!(written, "before\n\n| a |\n| --- |\n| 1 |\n\nafter\n");
}

#[test]
fn a_table_without_header_cells_still_writes_a_valid_table() {
    let doc = table(vec![vec![cell(vec![paragraph("a")]), cell(vec![paragraph("b")])], vec![cell(vec![paragraph("c")]), cell(vec![paragraph("d")])]]);
    assert_eq!(doc_to_markdown(&doc), "| a | b |\n| --- | --- |\n| c | d |\n");
}

#[test]
fn a_cell_with_two_paragraphs_keeps_both() {
    let doc = table(vec![vec![header("h")], vec![cell(vec![paragraph("first"), paragraph("second")])]]);
    assert_eq!(doc_to_markdown(&doc), "| h |\n| --- |\n| first second |\n");
}

#[test]
fn a_list_inside_a_cell_keeps_its_text() {
    let list = json!({"type": "bulletList", "content": [{"type": "listItem", "content": [paragraph("one")]}, {"type": "listItem", "content": [paragraph("two")]}]});
    let doc = table(vec![vec![header("h")], vec![cell(vec![list])]]);
    assert_eq!(doc_to_markdown(&doc), "| h |\n| --- |\n| one two |\n");
}

#[test]
fn a_quote_and_a_nested_table_inside_a_cell_keep_their_text() {
    let quote = json!({"type": "blockquote", "content": [paragraph("said")]});
    let inner = table(vec![vec![cell(vec![paragraph("inner")])]])["content"][0].clone();
    let doc = table(vec![vec![header("h"), header("i")], vec![cell(vec![quote]), cell(vec![inner])]]);
    assert_eq!(doc_to_markdown(&doc), "| h | i |\n| --- | --- |\n| said | inner |\n");
}

#[test]
fn a_math_block_inside_a_cell_stays_a_formula() {
    let math = json!({"type": "mathBlock", "attrs": {"latex": "x^2"}});
    let doc = table(vec![vec![header("h")], vec![cell(vec![math])]]);
    assert_eq!(doc_to_markdown(&doc), "| h |\n| --- |\n| $x^2$ |\n");
}

#[test]
fn a_table_with_no_rows_or_empty_rows_does_not_panic() {
    for doc in [json!({"type": "doc", "content": [{"type": "table"}]}), json!({"type": "doc", "content": [{"type": "table", "content": [{"type": "tableRow"}]}]})] {
        assert_eq!(doc_to_markdown(&doc), "");
    }
}

#[test]
fn a_merged_cell_is_written_once_and_padded() {
    let wide = json!({"type": "tableCell", "attrs": {"colspan": 2}, "content": [paragraph("wide")]});
    let doc = table(vec![vec![header("a"), header("b")], vec![wide]]);
    assert_eq!(doc_to_markdown(&doc), "| a | b |\n| --- | --- |\n| wide |  |\n");
}
