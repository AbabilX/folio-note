mod big_page;
mod client;
mod scenario;
mod scenario_lines;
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
        binary: PathBuf::from(value("--binary").unwrap_or_else(|| "folio-mcp".into())),
        agents: value("--agents").and_then(|v| v.parse().ok()).unwrap_or(50),
        pages: value("--pages").and_then(|v| v.parse().ok()).unwrap_or(20),
    }
}

fn run_agent(binary: PathBuf, data_dir: PathBuf, number: usize, pages: usize) -> Stats {
    let mut client = match McpClient::start(&binary, &data_dir, &format!("agent-{number}.log")) {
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

fn print_server_logs(data_dir: &std::path::Path) {
    let Ok(entries) = std::fs::read_dir(data_dir) else { return };
    for entry in entries.flatten() {
        let text = std::fs::read_to_string(entry.path()).unwrap_or_default();
        let unusual: Vec<&str> = text.lines().filter(|line| !line.contains("using notes in")).collect();
        if entry.path().extension().is_some_and(|ext| ext == "log") && !unusual.is_empty() {
            println!("server log {}:\n{}", entry.file_name().to_string_lossy(), unusual.join("\n"));
        }
    }
}

fn main() {
    let options = read_options();
    let data_dir = std::env::temp_dir().join(format!("folio-load-{}", std::process::id()));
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
    problems.extend(big_page::check(&options.binary, &data_dir, stats.pages_created - stats.pages_trashed));
    for problem in problems.iter().take(20) {
        println!("ERROR {problem}");
    }
    if !problems.is_empty() {
        print_server_logs(&data_dir);
    }
    println!("{} errors", problems.len());
    std::fs::remove_dir_all(&data_dir).ok();
    std::process::exit(if problems.is_empty() { 0 } else { 1 });
}
