mod common;

use common::parse;
use folio_markdown::{doc_to_markdown, doc_to_text};
use serde_json::{Value, json};

fn image_doc(width: Value, align: Value, caption: Value) -> Value {
    let attrs = json!({"id": "img456", "name": "photo.png", "kind": "image", "mime": "image/png", "size": 4096, "width": width, "align": align, "caption": caption});
    json!({"type": "doc", "content": [{"type": "attachment", "attrs": attrs}]})
}

#[test]
fn width_align_and_caption_are_read_from_the_link() {
    let doc = parse("[📎 photo.png](attachment:img456#w=420&a=center \"Sunset\")");
    assert_eq!(doc, image_doc(json!(420), json!("center"), json!("Sunset")));
}

#[test]
fn width_align_and_caption_are_written_to_the_link() {
    let doc = image_doc(json!(420), json!("right"), json!("Sunset"));
    assert_eq!(doc_to_markdown(&doc), "[📎 photo.png](attachment:img456#w=420&a=right \"Sunset\")\n");
}

#[test]
fn plain_image_link_is_unchanged() {
    let doc = parse("[📎 photo.png](attachment:img456)");
    assert_eq!(doc, image_doc(Value::Null, Value::Null, Value::Null));
    assert_eq!(doc_to_markdown(&doc), "[📎 photo.png](attachment:img456)\n");
}

#[test]
fn only_the_parts_that_are_set_are_written() {
    assert_eq!(doc_to_markdown(&image_doc(json!(300), Value::Null, Value::Null)), "[📎 photo.png](attachment:img456#w=300)\n");
    assert_eq!(doc_to_markdown(&image_doc(Value::Null, json!("left"), Value::Null)), "[📎 photo.png](attachment:img456#a=left)\n");
    assert_eq!(doc_to_markdown(&image_doc(Value::Null, Value::Null, json!("Hi"))), "[📎 photo.png](attachment:img456 \"Hi\")\n");
}

#[test]
fn caption_with_quotes_and_bangla_round_trips() {
    let doc = image_doc(json!(250), json!("center"), json!("আমার \"ছবি\" \\ ok"));
    let written = doc_to_markdown(&doc);
    assert_eq!(parse(&written), doc, "written: {written}");
}

#[test]
fn caption_line_breaks_become_spaces() {
    let written = doc_to_markdown(&image_doc(Value::Null, Value::Null, json!("one\ntwo")));
    assert_eq!(written, "[📎 photo.png](attachment:img456 \"one two\")\n");
}

#[test]
fn bad_layout_values_are_ignored() {
    for href in ["attachment:img456#w=abc&a=middle", "attachment:img456#w=0", "attachment:img456#w=999999", "attachment:img456#x=1", "attachment:img456#w=+5"] {
        let doc = parse(&format!("[📎 photo.png]({href})"));
        assert_eq!(doc, image_doc(Value::Null, Value::Null, Value::Null), "href {href}");
    }
}

#[test]
fn blank_caption_is_no_caption() {
    assert_eq!(doc_to_markdown(&image_doc(Value::Null, Value::Null, json!("  "))), "[📎 photo.png](attachment:img456)\n");
}

#[test]
fn unknown_attachment_with_layout_stays_a_link() {
    let doc = parse("[📎 gone.png](attachment:zzz#w=420)");
    assert_eq!(doc["content"][0]["type"], "paragraph");
}

#[test]
fn caption_is_part_of_the_page_text() {
    assert_eq!(doc_to_text(&image_doc(Value::Null, Value::Null, json!("Sunset"))), "photo.png — Sunset");
}
