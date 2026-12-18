mod common;

use common::{Cairn, first_number};
use pulldown_cmark::{Options, Parser};
use serde_json::{Value, json};
use std::time::{Duration, Instant};

const TIMES_PULLDOWN: u32 = 100;
const ROUNDS: usize = 5;

fn five_thousand_lines() -> String {
    let lines: Vec<String> = (1..=2500).map(|n| format!("Line {n} with **bold** text and বাংলা লেখা.")).collect();
    lines.join("\n\n")
}

fn pulldown_time(page: &str) -> Duration {
    let started = Instant::now();
    let options = Options::ENABLE_TABLES | Options::ENABLE_STRIKETHROUGH | Options::ENABLE_TASKLISTS;
    std::hint::black_box(Parser::new_ext(page, options).into_offset_iter().count());
    started.elapsed()
}

fn fastest(cairn: &mut Cairn, tool: &str, arguments: impl Fn(usize) -> Value) -> Duration {
    (0..ROUNDS)
        .map(|round| {
            let started = Instant::now();
            cairn.ok(tool, arguments(round));
            started.elapsed()
        })
        .min()
        .unwrap_or_default()
}

#[test]
#[cfg_attr(debug_assertions, ignore = "speed is only meaningful in release builds")]
fn line_tools_stay_fast_on_a_five_thousand_line_page() {
    let mut cairn = Cairn::started();
    let space = cairn.home_space();
    let markdown = five_thousand_lines();
    let page = first_number(&cairn.ok("create_page", json!({"space_id": space, "title": "Big", "markdown": markdown})));
    let ping = fastest(&mut cairn, "list_spaces", |_| json!({}));
    let budget = pulldown_time(&markdown) * TIMES_PULLDOWN + ping * 4;
    let timings = [
        ("read_page", fastest(&mut cairn, "read_page", |_| json!({"page_id": page, "start_line": 2400, "end_line": 2460}))),
        ("page_outline", fastest(&mut cairn, "page_outline", |_| json!({"page_id": page}))),
        ("edit_lines", fastest(&mut cairn, "edit_lines", |round| json!({"page_id": page, "start_line": 2501, "end_line": 2501, "new_markdown": format!("Edited {round}")}))),
        ("insert_lines", fastest(&mut cairn, "insert_lines", |round| json!({"page_id": page, "after_line": 10, "markdown": format!("\nInserted {round}\n")}))),
    ];
    for (tool, took) in timings {
        assert!(took < budget, "{tool} took {took:?}, budget {budget:?}");
    }
}
