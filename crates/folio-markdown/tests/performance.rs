mod common;

use folio_markdown::doc_to_markdown;
use common::parse;
use pulldown_cmark::{Options, Parser};
use std::time::{Duration, Instant};

const MAX_TIMES_PULLDOWN: u32 = 20;
const HARD_LIMIT: Duration = Duration::from_secs(1);

fn one_megabyte_page() -> String {
    let block = "## Heading\n\nSome **bold** text with a [link](https://example.com) and ==highlight== https://bare.example.com.\n\n- item one\n- item two\n  - [ ] task\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n```js\nlet x = 1;\n```\n\n";
    block.repeat(1_048_576 / block.len() + 1)
}

fn pulldown_time(page: &str) -> Duration {
    let started = Instant::now();
    let options = Options::ENABLE_TABLES | Options::ENABLE_STRIKETHROUGH | Options::ENABLE_TASKLISTS;
    std::hint::black_box(Parser::new_ext(page, options).into_offset_iter().count());
    started.elapsed()
}

#[test]
#[cfg_attr(debug_assertions, ignore = "speed is only meaningful in release builds")]
fn one_megabyte_converts_quickly() {
    let page = one_megabyte_page();
    let budget = (pulldown_time(&page) * MAX_TIMES_PULLDOWN).min(HARD_LIMIT);
    let started = Instant::now();
    let doc = parse(&page);
    let parse_time = started.elapsed();
    let started = Instant::now();
    doc_to_markdown(&doc);
    let write_time = started.elapsed();
    assert!(parse_time < budget, "parse took {parse_time:?}, budget {budget:?}");
    assert!(write_time < budget, "write took {write_time:?}, budget {budget:?}");
}
