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

fn attachment(id: &str, name: &str) -> Value {
    json!({"type": "attachment", "attrs": {"id": id, "name": name, "kind": "image", "mime": "image/png", "size": 1, "width": 80}})
}

#[test]
fn an_image_inside_a_cell_is_written_as_an_attachment_link() {
    let doc = table(vec![vec![header("h")], vec![cell(vec![attachment("abc123", "small.png")])]]);
    assert_eq!(doc_to_markdown(&doc), "| h |\n| --- |\n| [📎 small.png](attachment:abc123#w=80) |\n");
}

#[test]
fn text_and_an_image_in_one_cell_keep_both_in_order() {
    let doc = table(vec![vec![header("h")], vec![cell(vec![paragraph("before"), attachment("abc123", "a.png"), paragraph("after")])]]);
    assert_eq!(doc_to_markdown(&doc), "| h |\n| --- |\n| before [📎 a.png](attachment:abc123#w=80) after |\n");
}

#[test]
fn pipes_in_an_image_name_or_caption_do_not_break_the_row() {
    let mut image = attachment("abc123", "a|b.png");
    image["attrs"]["caption"] = json!("x|y");
    let doc = table(vec![vec![header("h")], vec![cell(vec![image])]]);
    let written = doc_to_markdown(&doc);
    let row = written.lines().nth(2).unwrap();
    assert_eq!(row, "| [📎 a\\|b.png](attachment:abc123#w=80 \"x\\|y\") |");
}

fn aligned(kind: &str, text: &str, align: Option<&str>) -> Value {
    json!({"type": kind, "attrs": {"align": align}, "content": [paragraph(text)]})
}

fn second_column_separator(header_align: Option<&str>, body: &[Option<&str>]) -> String {
    let mut rows = vec![vec![header("a"), aligned("tableHeader", "b", header_align)]];
    rows.extend(body.iter().map(|align| vec![cell(vec![paragraph("1")]), aligned("tableCell", "2", *align)]));
    doc_to_markdown(&table(rows)).lines().nth(1).unwrap().to_string()
}

#[test]
fn a_column_takes_its_alignment_from_its_header_cell_first() {
    assert_eq!(second_column_separator(Some("center"), &[Some("right"), Some("right")]), "| --- | :---: |");
}

#[test]
fn without_a_header_alignment_the_majority_of_the_column_wins() {
    assert_eq!(second_column_separator(None, &[Some("right"), Some("right"), None]), "| --- | ---: |");
    assert_eq!(second_column_separator(None, &[Some("right")]), "| --- | ---: |");
}

#[test]
fn one_odd_cell_does_not_decide_the_column_and_a_tie_means_no_alignment() {
    assert_eq!(second_column_separator(None, &[None, Some("right"), None, Some("center")]), "| --- | --- |");
    assert_eq!(second_column_separator(None, &[Some("right"), Some("center")]), "| --- | --- |");
}

#[test]
fn styles_markdown_cannot_hold_are_left_out_and_the_table_stays_valid() {
    let styled = json!({"type": "tableHeader", "attrs": {"background": "blue", "colwidth": [240]}, "content": [paragraph("x")]});
    let side_header = json!({"type": "tableHeader", "attrs": {"background": "red"}, "content": [paragraph("y")]});
    let doc = table(vec![vec![styled, header("h")], vec![side_header, cell(vec![paragraph("z")])]]);
    assert_eq!(doc_to_markdown(&doc), "| x | h |\n| --- | --- |\n| y | z |\n");
}

#[test]
fn parsed_cells_carry_every_editor_cell_attribute() {
    let doc = parse("| a |\n| --- |\n| 1 |\n");
    let first = &doc["content"][0]["content"][0]["content"][0]["attrs"];
    assert_eq!(first, &json!({"colspan": 1, "rowspan": 1, "colwidth": null, "align": null, "background": null}));
}
