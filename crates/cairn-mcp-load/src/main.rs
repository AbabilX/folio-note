mod big_page;
mod client;
mod scenario;
mod stats;

use client::McpClient;
use scenario::Agent;
use stats::Stats;
use std::path::PathBuf;
use std::thread;
use std::time::Instant;

struct Options {
    binary: PathBuf,
    agents: usize,
    pages: usize,
}

fn read_options() -> Options {
    let args: Vec<String> = std::env::args().collect();
    let value = |name: &str| args.iter().position(|a| a == name).and_then(|i| args.get(i + 1)).cloned();
    Options {
        binary: PathBuf::from(value("--binary").unwrap_or_else(|| "cairn-mcp".into())),
        agents: value("--agents").and_then(|v| v.parse().ok()).unwrap_or(50),
        pages: value("--pages").and_then(|v| v.parse().ok()).unwrap_or(20),
    }
}

fn run_agent(binary: PathBuf, data_dir: PathBuf, number: usize, pages: usize) -> Stats {
    let mut client = match McpClient::start(&binary, &data_dir) {
        Ok(client) => client,
        Err(error) => {
            let mut stats = Stats::default();
            stats.errors.push(format!("agent {number}: {error}"));
            return stats;
        }
    };
    let mut agent = Agent { client: &mut client, stats: Stats::default(), name: format!("Agent {number}") };
    agent.run(pages);
    agent.stats
}

fn main() {
    let options = read_options();
    let data_dir = std::env::temp_dir().join(format!("cairn-load-{}", std::process::id()));
    std::fs::create_dir_all(&data_dir).expect("temp dir");
    println!("{} agents x {} pages, data in {}", options.agents, options.pages, data_dir.display());

    let started = Instant::now();
    let workers: Vec<_> = (0..options.agents)
        .map(|number| {
            let (binary, dir) = (options.binary.clone(), data_dir.clone());
            thread::spawn(move || run_agent(binary, dir, number, options.pages))
        })
        .collect();
    let mut stats = Stats::default();
    for worker in workers {
        stats.merge(worker.join().unwrap_or_default());
    }
    let seconds = started.elapsed().as_secs_f64();

    println!("{}", stats.report());
    println!("{} calls in {:.1} s = {:.0} calls/s", stats.total_calls(), seconds, stats.total_calls() as f64 / seconds);
    let mut problems = stats.errors.clone();
    problems.extend(big_page::check(&options.binary, &data_dir, options.agents * options.pages));
    for problem in problems.iter().take(20) {
        println!("ERROR {problem}");
    }
    println!("{} errors", problems.len());
    std::fs::remove_dir_all(&data_dir).ok();
    std::process::exit(if problems.is_empty() { 0 } else { 1 });
}
