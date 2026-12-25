mod common;

use common::parse;
use folio_markdown::{doc_to_markdown, doc_to_text};
use std::time::{Duration, Instant};

fn deeper_and_deeper() -> String {
    (1..1500).map(|depth| format!("{} [!FAQ]- q\n", ">".repeat(depth))).collect()
}

#[test]
fn hostile_rich_blocks_finish_quickly_and_stay_json() {
    for markdown in [
        "<details>\n<summary>s</summary>\n".repeat(20_000),
        "<details>\n\n".repeat(20_000),
        "<details>\n".to_string() + &"\n".repeat(100_000),
        "</details>\n".repeat(20_000),
        "> [!FAQ]- q\n> a\n\n".repeat(10_000),
        deeper_and_deeper(),
        "> ".repeat(5000) + "[!TIP]- deep",
        "[^".repeat(100_000),
        format!("> [!TIP] {}", "**".repeat(100_000)),
        format!("<details>\n<summary>{}</summary>\nx\n</details>", "&".repeat(500_000)),
    ] {
        let started = Instant::now();
        let doc = parse(&markdown);
        parse(&doc_to_markdown(&doc));
        doc_to_text(&doc);
        assert!(started.elapsed() < Duration::from_secs(20), "{:?}", &markdown[..40]);
        assert!(serde_json::from_str::<serde_json::Value>(&doc.to_string()).is_ok());
    }
}
