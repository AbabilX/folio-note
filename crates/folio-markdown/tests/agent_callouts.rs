mod common;

use common::parse;
use folio_markdown::{doc_to_markdown, doc_to_text};
use serde_json::Value;

fn blocks(markdown: &str) -> Vec<Value> {
    parse(markdown)["content"].as_array().unwrap().clone()
}

#[test]
fn named_callouts_use_the_folio_icons() {
    for (names, icon) in [
        (&["TIP", "hint"][..], "💡"),
        (&["NOTE", "Info"], "ℹ️"),
        (&["SUCCESS", "check", "done"], "✅"),
        (&["WARNING", "caution", "Attention"], "⚠️"),
        (&["IMPORTANT"], "❗"),
        (&["TODO", "example"], "📌"),
        (&["QUESTION", "faq", "help"], "❓"),
        (&["DANGER", "error", "bug", "failure"], "🔥"),
    ] {
        for name in names {
            let found = blocks(&format!("> [!{name}]\n> text"));
            assert_eq!(found.len(), 1, "{name}");
            assert_eq!(found[0]["type"], "callout", "{name}");
            assert_eq!(found[0]["attrs"]["icon"], icon, "{name}");
            assert_eq!(doc_to_text(&found[0]), "text", "{name}");
        }
    }
}

#[test]
fn a_title_becomes_bold_first_text() {
    let markdown = "> [!WARNING] Read this\n>\n> body";
    assert_eq!(doc_to_markdown(&parse(markdown)), "> ⚠️ **Read this**\n> body\n");
    assert_eq!(doc_to_markdown(&parse("> [!TIP]")), "> 💡\n");
}

#[test]
fn a_foldable_callout_becomes_a_toggle() {
    for mark in ["-", "+"] {
        let found = blocks(&format!("> [!FAQ]{mark} Why <so>?\n> Because.\n>\n> - one\n\nafter"));
        assert_eq!(found[0]["type"], "details");
        assert_eq!(found[0]["content"][0]["content"][0]["text"], "Why <so>?");
        assert_eq!(doc_to_text(&found[0]["content"][1]), "Because.");
        assert_eq!(found[0]["content"][2]["type"], "bulletList");
        assert_eq!(doc_to_text(&found[1]), "after");
    }
    assert_eq!(blocks("> [!faq]-\n> x")[0]["content"][0]["content"][0]["text"], "Faq");
}

#[test]
fn unknown_and_escaped_markers_stay_quotes() {
    for markdown in ["> [!NOPE]\n> x", "> \\[!TIP\\] x", "> [!TIP]x", "> a\n> [!TIP]"] {
        assert_eq!(blocks(markdown)[0]["type"], "blockquote", "{markdown}");
        assert!(doc_to_text(&parse(markdown)).contains("[!"), "{markdown}");
    }
    assert_eq!(blocks("[!TIP] x")[0]["type"], "paragraph");
}

#[test]
fn footnotes_stay_readable_text() {
    for markdown in ["text[^1]\n\n[^1]: note", "text[^a]\n\n[^a]: https://example.com", "text[^1]\n\n[^1]: a longer note"] {
        let text = doc_to_text(&parse(markdown));
        let note = markdown.rsplit(": ").next().unwrap();
        assert!(text.starts_with("text[^"), "{text}");
        assert!(text.contains(note), "{text}");
        assert!(doc_to_markdown(&parse(markdown)).starts_with("text\\[^"), "{markdown}");
    }
}
