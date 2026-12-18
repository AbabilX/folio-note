use super::blocks::render_blocks;
use crate::node;
use serde_json::Value;

pub fn toggle(block: &Value) -> String {
    let children = node::children(block);
    let summary = children.first().filter(|first| node::kind(first) == "detailsSummary");
    let title: String = summary.map(|first| node::children(first).iter().map(node::text_value).collect()).unwrap_or_default();
    let body_start = usize::from(summary.is_some());
    let body = render_blocks(&children[body_start..], false);
    let body = if body.is_empty() { "&nbsp;".to_string() } else { body };
    format!("<details><summary>{}</summary>\n\n{body}\n\n</details>", encode_summary(&title))
}

fn encode_summary(title: &str) -> String {
    title.replace('\n', " ").replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;")
}

pub fn math_block(block: &Value) -> String {
    let latex = node::attr_str(block, "latex").unwrap_or("").trim();
    if latex.is_empty() { String::new() } else { format!("$$\n{latex}\n$$") }
}

pub fn columns(block: &Value) -> String {
    let cells: Vec<String> = node::children(block)
        .iter()
        .map(|column| {
            let body = render_blocks(node::children(column), false);
            let body = if body.is_empty() { "&nbsp;".to_string() } else { body };
            format!(":::column\n{body}\n:::")
        })
        .collect();
    format!("::::columns\n{}\n::::", cells.join("\n"))
}
