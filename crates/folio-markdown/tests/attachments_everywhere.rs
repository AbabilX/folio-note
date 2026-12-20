use folio_markdown::doc_to_markdown;
use serde_json::{Value, json};

fn attachment(id: &str) -> Value {
    json!({"type": "attachment", "attrs": {"id": id, "name": "p.png", "kind": "image", "mime": "image/png", "size": 1}})
}

fn paragraph(text: &str) -> Value {
    json!({"type": "paragraph", "content": [{"type": "text", "text": text}]})
}

fn markdown_of(block: Value) -> String {
    doc_to_markdown(&json!({"type": "doc", "content": [block]}))
}

#[test]
fn an_image_inside_a_toggle_is_kept() {
    let toggle = json!({"type": "details", "content": [{"type": "detailsSummary", "content": [{"type": "text", "text": "more"}]}, attachment("t1")]});
    assert!(markdown_of(toggle).contains("](attachment:t1)"));
}

#[test]
fn an_image_inside_a_column_is_kept() {
    let columns = json!({"type": "columns", "content": [{"type": "column", "content": [attachment("c1")]}, {"type": "column", "content": [paragraph("x")]}]});
    assert!(markdown_of(columns).contains("](attachment:c1)"));
}

#[test]
fn an_image_inside_a_quote_and_a_list_is_kept() {
    let quote = json!({"type": "blockquote", "content": [attachment("q1")]});
    let list = json!({"type": "bulletList", "content": [{"type": "listItem", "content": [paragraph("a"), attachment("l1")]}]});
    assert!(markdown_of(quote).contains("](attachment:q1)"));
    assert!(markdown_of(list).contains("](attachment:l1)"));
}

#[test]
fn an_image_inside_a_table_inside_a_column_is_kept() {
    let cell = json!({"type": "tableCell", "content": [attachment("n1")]});
    let table = json!({"type": "table", "content": [{"type": "tableRow", "content": [cell]}]});
    let columns = json!({"type": "columns", "content": [{"type": "column", "content": [table]}]});
    assert!(markdown_of(columns).contains("](attachment:n1)"));
}
