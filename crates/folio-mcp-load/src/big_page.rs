use crate::client::McpClient;
use crate::scenario::first_number;
use serde_json::json;
use std::path::Path;
use std::time::Instant;

pub fn check(binary: &Path, data_dir: &Path, expected_pages: usize) -> Vec<String> {
    let mut problems = Vec::new();
    let mut client = match McpClient::start(binary, data_dir, "checker.log") {
        Ok(client) => client,
        Err(error) => return vec![error],
    };
    let tree = client.call("list_tree", json!({ "space_id": 1 })).map(|r| r.text).unwrap_or_default();
    let pages = tree.matches("[page ").count();
    if pages != expected_pages {
        problems.push(format!("expected {expected_pages} pages in the tree, found {pages}"));
    }

    let paragraph = "এটা একটা লম্বা লাইন with English words and **bold** text. ".repeat(20);
    let markdown: String = (0..1000).map(|i| format!("## Part {i}\n\n{paragraph}\n\n")).collect();
    println!("big page: {:.1} MB of markdown", markdown.len() as f64 / 1_048_576.0);

    let started = Instant::now();
    let created = client.call("create_page", json!({ "space_id": 1, "title": "Big page", "markdown": markdown }));
    println!("big page create: {:.0} ms", started.elapsed().as_secs_f64() * 1000.0);
    let Some(page) = created.ok().and_then(|r| first_number(&r.text)) else {
        problems.push("big page was not created".into());
        return problems;
    };

    let started = Instant::now();
    let read = client.call("read_page", json!({ "page_id": page })).map(|r| r.text).unwrap_or_default();
    println!("big page read: {:.0} ms", started.elapsed().as_secs_f64() * 1000.0);
    if !read.contains("## Part 999") {
        problems.push("big page lost its last part".into());
    }
    problems
}
