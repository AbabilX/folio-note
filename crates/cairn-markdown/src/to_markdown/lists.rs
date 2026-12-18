use super::blocks::{prefix_lines, render_blocks};
use crate::node;
use serde_json::Value;

pub fn family(block: &Value) -> Option<&'static str> {
    match node::kind(block) {
        "bulletList" | "taskList" => Some("bullet"),
        "orderedList" => Some("ordered"),
        _ => None,
    }
}

pub fn can_follow_tightly(before: &Value, block: &Value) -> bool {
    let starts_at_one = node::kind(block) != "orderedList" || block["attrs"]["start"].as_u64().unwrap_or(1) == 1;
    node::kind(before) == "paragraph" && family(block).is_some() && starts_at_one
}

pub fn render_list(list: &Value, alternate: bool) -> String {
    let start = list["attrs"]["start"].as_u64().unwrap_or(1);
    let mut out = String::new();
    for (index, item) in node::children(list).iter().enumerate() {
        let marker = match node::kind(list) {
            "orderedList" => format!("{}{} ", start.saturating_add(index as u64), if alternate { ')' } else { '.' }),
            _ => format!("{} ", if alternate { '*' } else { '-' }),
        };
        let checkbox = match node::kind(list) {
            "taskList" if item["attrs"]["checked"].as_bool() == Some(true) => "[x] ",
            "taskList" => "[ ] ",
            _ => "",
        };
        let body = render_blocks(node::children(item), true);
        let body = if body.is_empty() { "&nbsp;".to_string() } else { body };
        if index > 0 {
            out.push('\n');
        }
        let indent = " ".repeat(marker.chars().count());
        out.push_str(&prefix_lines(&body, &format!("{marker}{checkbox}"), &indent, ""));
    }
    out
}
