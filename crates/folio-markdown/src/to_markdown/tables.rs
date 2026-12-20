use super::inline::{Context, render_inline};
use crate::node;
use serde_json::{Value, json};

pub fn render_table(table: &Value) -> String {
    let rows: Vec<Vec<String>> = node::children(table).iter().map(|row| node::children(row).iter().map(cell_text).collect()).collect();
    let width = rows.iter().map(Vec::len).max().unwrap_or(0);
    if width == 0 {
        return String::new();
    }
    let header = node::children(table).first().map(node::children).unwrap_or(&[]);
    let alignments: Vec<&str> = (0..width).map(|column| alignment_marker(header.get(column))).collect();
    let mut lines = vec![table_line(&rows[0], width), format!("| {} |", alignments.join(" | "))];
    lines.extend(rows[1..].iter().map(|row| table_line(row, width)));
    lines.join("\n")
}

fn cell_text(cell: &Value) -> String {
    let mut parts = Vec::new();
    collect_lines(node::children(cell), &mut parts);
    parts.join(" ")
}

fn collect_lines(blocks: &[Value], parts: &mut Vec<String>) {
    for block in blocks {
        let kind = node::kind(block);
        let line = if kind == "mathBlock" {
            let math = json!({"type": "mathInline", "attrs": {"latex": node::attr_str(block, "latex").unwrap_or("")}});
            render_inline(&[math], Context::TableCell)
        } else if CONTAINERS.contains(&kind) {
            collect_lines(node::children(block), parts);
            continue;
        } else {
            render_inline(node::children(block), Context::TableCell)
        };
        if !line.is_empty() {
            parts.push(line);
        }
    }
}

const CONTAINERS: [&str; 12] = ["bulletList", "orderedList", "taskList", "listItem", "taskItem", "blockquote", "table", "tableRow", "tableCell", "tableHeader", "details", "column"];

fn table_line(cells: &[String], width: usize) -> String {
    let padded: Vec<&str> = (0..width).map(|column| cells.get(column).map_or("", String::as_str)).collect();
    format!("| {} |", padded.join(" | "))
}

fn alignment_marker(cell: Option<&Value>) -> &'static str {
    match cell.and_then(|cell| node::attr_str(cell, "align")) {
        Some("left") => ":---",
        Some("center") => ":---:",
        Some("right") => "---:",
        _ => "---",
    }
}
