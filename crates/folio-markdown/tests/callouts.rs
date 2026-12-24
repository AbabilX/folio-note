mod common;

use common::parse;
use folio_markdown::doc_to_markdown;
use serde_json::json;

#[test]
fn every_look_is_read_and_written_back() {
    for icon in ["💡", "ℹ️", "✅", "⚠️", "❗", "📌", "❓", "🔥"] {
        let written = format!("> {icon} text\n");
        let doc = parse(&written);
        assert_eq!(doc["content"][0]["type"], "callout", "{icon}");
        assert_eq!(doc["content"][0]["attrs"], json!({"icon": icon}));
        assert_eq!(doc_to_markdown(&doc), written);
    }
}

#[test]
fn the_variation_selector_may_be_missing_or_extra() {
    for (written, icon) in [("> \u{26a0} a", "⚠️"), ("> \u{2139} a", "ℹ️"), ("> \u{2757}\u{fe0f} a", "❗")] {
        let doc = parse(written);
        assert_eq!(doc["content"][0]["attrs"]["icon"], icon, "{written}");
        assert_eq!(doc["content"][0]["content"][0]["text"], "a");
    }
}

#[test]
fn other_emoji_and_glued_text_stay_quotes() {
    for written in ["> 🎉 party", "> 📌pin", "> a ⚠️ b"] {
        assert_eq!(parse(written)["content"][0]["type"], "blockquote", "{written}");
    }
}

#[test]
fn a_missing_or_unknown_icon_is_written_as_a_tip() {
    for attrs in [json!({}), json!({"icon": "x\n# heading"}), json!({"icon": 3})] {
        let doc = json!({"type": "doc", "content": [{"type": "callout", "attrs": attrs, "content": [{"type": "text", "text": "a"}]}]});
        assert_eq!(doc_to_markdown(&doc), "> 💡 a\n");
    }
}
