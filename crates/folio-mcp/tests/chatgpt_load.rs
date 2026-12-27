//! The short version of the load run. The long one:
//! `cargo run --release -p folio-chatgpt-load -- --binary target/release/folio-mcp`
#![cfg(target_os = "macos")]

use folio_chatgpt_load::{Options, run};

fn check(users: usize, at_once: usize, sessions: usize) {
    let mut outcome = run(&Options { mcp: env!("CARGO_BIN_EXE_folio-mcp").into(), users, at_once, sessions });
    let report = outcome.report();
    println!("{report}");
    assert!(outcome.stats.errors.is_empty(), "{report}");
}

#[test]
fn forty_people_use_chatgpt_at_once() {
    check(40, 20, 12);
}

#[test]
#[ignore = "takes about a minute"]
fn a_thousand_people_use_chatgpt() {
    check(1000, 50, 60);
}
