mod common;

use common::{parse, read_fixture};
use folio_markdown::{doc_to_markdown, doc_to_text};
use serde_json::json;

fn written(name: &str) -> String {
    doc_to_markdown(&parse(&read_fixture(name, "md")))
}

#[test]
fn new_block_fixtures_are_written_back_as_their_source() {
    for name in ["toggle", "math", "mermaid", "columns"] {
        assert_eq!(written(name), read_fixture(name, "md").replace("Display $$a+b$$", "Display $a+b$").replace("money $5 or $10", "money \\$5 or \\$10"), "fixture {name}");
    }
}

#[test]
fn colours_write_their_allowed_tags() {
    let first_line = written("colors").lines().next().unwrap().to_string();
    assert_eq!(first_line, "Plain <span data-color=\"red\">red text</span> and <mark data-color=\"yellow\">yellow mark</mark>.");
}

#[test]
fn unknown_colours_and_extra_attributes_are_never_written() {
    let doc = json!({"type": "doc", "content": [{"type": "paragraph", "content": [
        {"type": "text", "text": "a", "marks": [{"type": "textColor", "attrs": {"color": "\" onclick=\"x"}}]},
        {"type": "text", "text": "b", "marks": [{"type": "highlight", "attrs": {"color": "url(x)"}}]},
    ]}]});
    assert_eq!(doc_to_markdown(&doc), "a==b==\n");
}

#[test]
fn html_text_that_looks_like_a_colour_stays_escaped_text() {
    let doc = parse("Evil <span data-color=\"red\" onclick=\"alert(1)\">x</span>");
    assert_eq!(doc["content"][0]["content"][0]["text"], "Evil <span data-color=\"red\" onclick=\"alert(1)\">x</span>");
    assert!(doc_to_markdown(&doc).starts_with("Evil \\<span"));
}

#[test]
fn toggles_inside_lists_and_quotes_keep_their_place() {
    let doc = parse("- item\n\n  <details><summary>T</summary>\n\n  inside\n\n  </details>\n\n> <details><summary>Q</summary>\n>\n> quoted");
    assert_eq!(doc["content"][0]["content"][0]["content"][1]["type"], "details");
    assert_eq!(doc["content"][1]["content"][0]["type"], "details");
    assert_eq!(parse(&doc_to_markdown(&doc)), doc);
}

#[test]
fn stray_closing_tags_and_lonely_columns_stay_text() {
    let doc = parse("</details>\n\n::::columns\n:::column\nonly one\n:::\n::::");
    assert_eq!(doc["content"][0]["content"][0]["text"], "</details>");
    assert_eq!(doc["content"][1]["type"], "paragraph");
}

#[test]
fn text_that_looks_like_new_syntax_is_escaped() {
    let doc = json!({"type": "doc", "content": [{"type": "paragraph", "content": [{"type": "text", "text": ":::column costs $5"}]}]});
    let markdown = doc_to_markdown(&doc);
    assert_eq!(markdown, "\\:::column costs \\$5\n");
    assert_eq!(parse(&markdown), doc);
}

#[test]
fn plain_text_includes_summaries_and_math() {
    let text = doc_to_text(&parse("<details><summary>Title</summary>\n\nBody $x^2$\n\n</details>\n\n$$\ny\n$$"));
    assert_eq!(text, "Title\nBody x^2\ny");
}
