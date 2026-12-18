mod common;

use folio_markdown::doc_to_markdown;
use common::parse;
use serde_json::json;

#[test]
fn empty_markdown_is_one_empty_paragraph() {
    assert_eq!(parse(""), json!({"type": "doc", "content": [{"type": "paragraph"}]}));
    assert_eq!(parse("   \n\n"), json!({"type": "doc", "content": [{"type": "paragraph"}]}));
}

#[test]
fn known_attachment_becomes_an_attachment_node() {
    let doc = parse("[📎 old name](attachment:abc123)");
    let expected = json!({"type": "attachment", "attrs": {"id": "abc123", "name": "report.pdf", "kind": "pdf", "mime": "application/pdf", "size": 2048, "width": null, "align": null, "caption": null}});
    assert_eq!(doc["content"][0], expected);
    assert_eq!(doc_to_markdown(&doc), "[📎 report.pdf](attachment:abc123)\n");
}

#[test]
fn unknown_attachment_stays_a_link() {
    let doc = parse("[📎 gone.txt](attachment:zzz)");
    assert_eq!(doc["content"][0]["type"], "paragraph");
    assert_eq!(doc["content"][0]["content"][0]["marks"][0]["attrs"]["href"], "attachment:zzz");
}

#[test]
fn attachment_name_brackets_are_removed() {
    let doc = json!({"type": "doc", "content": [{"type": "attachment", "attrs": {"id": "abc123", "name": "a [b] c", "kind": "other", "mime": "", "size": 1}}]});
    assert_eq!(doc_to_markdown(&doc), "[📎 a b c](attachment:abc123)\n");
}

#[test]
fn callout_is_written_as_quote_with_bulb() {
    let doc = json!({"type": "doc", "content": [{"type": "callout", "content": [{"type": "text", "text": "Hi "}, {"type": "text", "marks": [{"type": "bold"}], "text": "you"}]}]});
    assert_eq!(doc_to_markdown(&doc), "> 💡 Hi **you**\n");
}

#[test]
fn image_becomes_alt_text_linked_to_url() {
    let doc = parse("See ![a cat](https://example.com/cat.png) here");
    let content = &doc["content"][0]["content"];
    assert_eq!(content[1]["text"], "a cat");
    assert_eq!(content[1]["marks"][0]["attrs"]["href"], "https://example.com/cat.png");
}

#[test]
fn image_without_alt_uses_the_url_as_text() {
    let doc = parse("![](https://example.com/x.png)");
    assert_eq!(doc["content"][0]["content"][0]["text"], "https://example.com/x.png");
}

#[test]
fn raw_html_is_literal_text() {
    let doc = parse("<script>alert(1)</script>\n\nhi <img src=x onerror=y>");
    assert_eq!(doc["content"][0]["content"][0]["text"], "<script>alert(1)</script>");
    assert_eq!(doc["content"][1]["content"][0]["text"], "hi <img src=x onerror=y>");
    let written = doc_to_markdown(&doc);
    assert!(written.contains("\\<script>"), "{written}");
}

#[test]
fn empty_paragraphs_survive_as_nbsp() {
    let doc = json!({"type": "doc", "content": [{"type": "paragraph"}, {"type": "paragraph", "content": [{"type": "text", "text": "x"}]}]});
    assert_eq!(doc_to_markdown(&doc), "&nbsp;\n\nx\n");
    assert_eq!(parse(&doc_to_markdown(&doc)), doc);
}

#[test]
fn empty_document_writes_nothing() {
    assert_eq!(doc_to_markdown(&parse("")), "");
}

#[test]
fn task_list_is_written_with_boxes() {
    assert_eq!(doc_to_markdown(&parse("- [x] done\n  - [ ] child")), "- [x] done\n  - [ ] child\n");
}

#[test]
fn ordered_list_keeps_its_start() {
    assert_eq!(doc_to_markdown(&parse("3. a\n4. b")), "3. a\n4. b\n");
}

#[test]
fn table_is_written_as_gfm() {
    let written = doc_to_markdown(&parse("| a | b |\n|:-|-:|\n| 1 | 2 |"));
    assert_eq!(written, "| a | b |\n| :--- | ---: |\n| 1 | 2 |\n");
}

#[test]
fn code_block_fence_outgrows_its_content() {
    let doc = json!({"type": "doc", "content": [{"type": "codeBlock", "attrs": {"language": "md"}, "content": [{"type": "text", "text": "```\nx\n```"}]}]});
    assert_eq!(doc_to_markdown(&doc), "````md\n```\nx\n```\n````\n");
}

#[test]
fn garbage_json_does_not_panic() {
    let samples = [json!(null), json!(42), json!({"type": "doc"}), json!({"type": "doc", "content": "x"}), json!({"type": "doc", "content": [1, {"type": 3}, {"type": "heading", "attrs": {"level": "x"}}, {"type": "text", "marks": [7]}]})];
    for sample in samples {
        doc_to_markdown(&sample);
        folio_markdown::doc_to_text(&sample);
    }
}
