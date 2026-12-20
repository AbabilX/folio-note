use super::blocks::attachment_link;
use super::inline::{Context, render_inline};
use crate::node;
use serde_json::{Value, json};

pub fn render_table(table: &Value) -> String {
    let rows: Vec<Vec<String>> = node::children(table).iter().map(|row| node::children(row).iter().map(cell_text).collect()).collect();
    let width = rows.iter().map(Vec::len).max().unwrap_or(0);
    if width == 0 {
        return String::new();
    }
    let alignments: Vec<&str> = (0..width).map(|column| alignment_marker(column_alignment(table, column))).collect();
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
        } else if kind == "attachment" {
            attachment_link(block, true)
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

const CONTAINERS: [&str; 13] = ["bulletList", "orderedList", "taskList", "listItem", "taskItem", "blockquote", "table", "tableRow", "tableCell", "tableHeader", "details", "column", "columns"];

fn table_line(cells: &[String], width: usize) -> String {
    let padded: Vec<&str> = (0..width).map(|column| cells.get(column).map_or("", String::as_str)).collect();
    format!("| {} |", padded.join(" | "))
}

fn cell_alignment(cell: &Value) -> Option<&str> {
    node::attr_str(cell, "align").filter(|align| ["left", "center", "right"].contains(align))
}

fn column_alignment(table: &Value, column: usize) -> Option<&str> {
    let rows = node::children(table);
    let header_cell = rows.first().and_then(|row| node::children(row).get(column)).filter(|cell| node::kind(cell) == "tableHeader");
    if let Some(align) = header_cell.and_then(cell_alignment) {
        return Some(align);
    }
    let body_rows = if header_cell.is_some() { &rows[1..] } else { rows };
    let values: Vec<Option<&str>> = body_rows.iter().filter_map(|row| node::children(row).get(column)).map(cell_alignment).collect();
    clear_winner(&values)
}

fn clear_winner<'a>(values: &[Option<&'a str>]) -> Option<&'a str> {
    let mut counts: Vec<(Option<&str>, usize)> = Vec::new();
    for value in values {
        match counts.iter_mut().find(|(seen, _)| seen == value) {
            Some((_, count)) => *count += 1,
            None => counts.push((*value, 1)),
        }
    }
    counts.sort_by(|a, b| b.1.cmp(&a.1));
    match counts.as_slice() {
        [(winner, top), (_, next), ..] if top > next => *winner,
        [(winner, _)] => *winner,
        _ => None,
    }
}

fn alignment_marker(align: Option<&str>) -> &'static str {
    match align {
        Some("left") => ":---",
        Some("center") => ":---:",
        Some("right") => "---:",
        _ => "---",
    }
}
