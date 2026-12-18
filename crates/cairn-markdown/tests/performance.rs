mod common;

use cairn_markdown::doc_to_markdown;
use common::parse;
use std::time::{Duration, Instant};

fn one_megabyte_page() -> String {
    let block = "## Heading\n\nSome **bold** text with a [link](https://example.com) and ==highlight== https://bare.example.com.\n\n- item one\n- item two\n  - [ ] task\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n```js\nlet x = 1;\n```\n\n";
    block.repeat(1_048_576 / block.len() + 1)
}

#[test]
fn one_megabyte_converts_quickly() {
    let page = one_megabyte_page();
    let limit = if cfg!(debug_assertions) { Duration::from_secs(10) } else { Duration::from_millis(200) };
    let started = Instant::now();
    let doc = parse(&page);
    let parse_time = started.elapsed();
    let started = Instant::now();
    doc_to_markdown(&doc);
    let write_time = started.elapsed();
    assert!(parse_time < limit, "parse took {parse_time:?}");
    assert!(write_time < limit, "write took {write_time:?}");
}
