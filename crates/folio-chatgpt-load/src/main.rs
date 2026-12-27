use folio_chatgpt_load::{Options, run};
use std::path::PathBuf;

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let value = |name: &str| args.iter().position(|arg| arg == name).and_then(|at| args.get(at + 1)).cloned();
    let number = |name: &str, usual: usize| value(name).and_then(|text| text.parse().ok()).unwrap_or(usual);
    let options = Options {
        mcp: PathBuf::from(value("--binary").unwrap_or_else(|| "folio-mcp".into())),
        users: number("--users", 1000),
        at_once: number("--at-once", 50),
        sessions: number("--sessions", 60),
    };
    let mut outcome = run(&options);
    println!("{}", outcome.report());
    std::process::exit(if outcome.stats.errors.is_empty() { 0 } else { 1 });
}
