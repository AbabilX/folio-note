mod common;

use folio_markdown::{doc_to_markdown, doc_to_text};
use common::parse;

fn tricky_inputs() -> Vec<String> {
    let mut nested_list = String::new();
    for level in 0..200 {
        nested_list.push_str(&format!("{}- level {level}\n", "  ".repeat(level)));
    }
    vec![
        nested_list,
        ">".repeat(5000) + " deep quote",
        "*".repeat(10000),
        "[".repeat(5000) + &"]".repeat(5000),
        "=".repeat(9999),
        "word ".repeat(220_000),
        "```rust\nunclosed fence\nstill code".into(),
        "~~~\n".into(),
        "\0\0null\0bytes\0".into(),
        "😀🇧🇩👨‍👩‍👧 مرحبا עברית বাংলা লেখা".into(),
        "| a |\n|---|\n| b | c | d |\n|".into(),
        "- [ ]\n- [x]\n-\n1.\n#\n>".into(),
        "<u><u></u>".into(),
        "==a **b== c**".into(),
        "\r\n\r\n\t\t- x\r\n".into(),
        "[x](<> \"t\") ![](  ) [a]: b".into(),
        "\u{feff}\u{200b}\u{202e}reversed".into(),
    ]
}

#[test]
fn never_panics_on_tricky_input() {
    for input in tricky_inputs() {
        let doc = parse(&input);
        let written = doc_to_markdown(&doc);
        doc_to_text(&doc);
        parse(&written);
    }
}

#[test]
fn deep_nesting_still_fits_a_json_parser() {
    for input in tricky_inputs() {
        let text = serde_json::to_string(&parse(&input)).unwrap();
        assert!(serde_json::from_str::<serde_json::Value>(&text).is_ok());
    }
}
