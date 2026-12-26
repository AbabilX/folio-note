mod common;

use common::parse;
use folio_markdown::{doc_to_markdown, doc_to_text};
use serde_json::Value;

fn first(markdown: &str) -> Value {
    parse(markdown)["content"][0].clone()
}

fn assert_toggle(markdown: &str, summary: &str, body: &str) {
    let toggle = first(markdown);
    assert_eq!(toggle["type"], "details", "{markdown:?}");
    assert_eq!(toggle["content"][0]["content"][0]["text"], summary, "{markdown:?}");
    assert_eq!(doc_to_text(&toggle["content"][1]), body, "{markdown:?}");
    assert_eq!(parse(markdown)["content"].as_array().unwrap().len(), 1, "{markdown:?}");
}

#[test]
fn the_summary_may_be_on_the_next_line() {
    for markdown in [
        "<details>\n<summary>Question?</summary>\n\nanswer\n\n</details>",
        "<details>\n<summary>Question?</summary>\nanswer\n</details>",
        "<details>\n\n  <summary>Question?</summary>\n\nanswer\n</details>",
        "<details open>\n<summary>Question?</summary>\n\nanswer\n\n</details>",
        "<details open><summary>Question?</summary>\nanswer</details>",
        "  <details>\n  <summary>Question?</summary>\n  answer\n  </details>",
        "<details><summary>Question?</summary>answer</details>",
        "<DETAILS>\n<SUMMARY>Question?</SUMMARY>\nanswer\n</DETAILS>",
    ] {
        assert_toggle(markdown, "Question?", "answer");
    }
}

#[test]
fn entities_and_marks_in_the_summary_read_as_before() {
    assert_toggle("<details>\n<summary>a &lt; b **c**</summary>\nx\n</details>", "a < b **c**", "x");
}

#[test]
fn toggles_nest_and_sit_in_quotes() {
    let outer = first("<details>\n<summary>a</summary>\n<details>\n<summary>b</summary>\ninner\n</details>\n</details>");
    assert_eq!(outer["content"][1]["type"], "details");
    let quote = first("> <details>\n> <summary>a</summary>\n> x\n> </details>");
    assert_eq!(quote["content"][0]["type"], "details");
}

#[test]
fn code_inside_a_toggle_is_kept() {
    let toggle = first("<details>\n<summary>s</summary>\n```html\n<details>\n\n<summary>no</summary>\n</details>\n```\n</details>");
    assert_eq!(toggle["type"], "details");
    assert_eq!(toggle["content"][1]["type"], "codeBlock");
    assert_eq!(toggle["content"][1]["content"][0]["text"], "<details>\n\n<summary>no</summary>\n</details>");
}

#[test]
fn code_and_math_are_never_changed() {
    let code = "<details>\n<summary>x</summary>\n</details>\n> [!TIP]\n[^1]: n";
    for markdown in [format!("```\n{code}\n```"), format!("~~~\n{code}\n~~~"), format!("- ```\n  {}\n  ```", code.replace('\n', "\n  "))] {
        let written = doc_to_markdown(&parse(&markdown));
        assert!(serde_json::to_string(&parse(&markdown)).unwrap().contains(&serde_json::to_string(code).unwrap()[1..10]), "{written}");
        assert!(!written.contains("details><summary>"), "{written}");
        assert!(!written.contains('💡'), "{written}");
    }
    let indented = first("    <details>\n    <summary>x</summary>\n    > [!TIP]");
    assert_eq!(indented["type"], "codeBlock");
    assert_eq!(indented["content"][0]["text"], "<details>\n<summary>x</summary>\n> [!TIP]");
    let span = first("a `\n</details>` b");
    assert_eq!(span["type"], "paragraph");
    assert_ne!(first("$$\n<details>\n<summary>x</summary>\n$$")["type"], "details");
}

#[test]
fn plain_style_tags_in_a_summary_are_left_out() {
    for summary in ["<b>Question?</b>", "<strong>Question?</strong>", "<h3>Question?</h3>", "<b><i>Ques</i>tion?</b>", "<CODE>Question?</CODE>"] {
        assert_toggle(&format!("<details>\n<summary>{summary}</summary>\n\nanswer\n\n</details>"), "Question?", "answer");
    }
}

#[test]
fn a_summary_with_html_stays_text() {
    let markdown = "<details>\n<summary><script>alert(1)</script></summary>\n\nx\n\n</details>";
    assert_eq!(first(markdown)["type"], "paragraph");
}
