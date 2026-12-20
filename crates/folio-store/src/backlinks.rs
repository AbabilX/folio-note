use super::file_map::{extract_page_links, parse_exact_page_href, scan_text_page_links};
use super::{Node, Result, Store};
use serde::Serialize;
use serde_json::Value;

const SNIPPET_LENGTH: usize = 140;
const SNIPPET_LEAD: usize = 40;

#[derive(Debug, Clone, Serialize)]
pub struct Backlink {
    pub node: Node,
    pub snippet: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct Backlinks {
    pub items: Vec<Backlink>,
    pub more: bool,
}

struct Line {
    text: String,
    link_offset: usize,
}

fn link_target(child: &Value) -> Option<i64> {
    let marks = child.get("marks")?.as_array()?;
    marks.iter().find_map(|mark| {
        let is_link = mark.get("type").and_then(Value::as_str) == Some("link");
        let href = mark.get("attrs")?.get("href")?.as_str()?;
        if is_link { parse_exact_page_href(href) } else { None }
    })
}

fn line_of_block(children: &[Value], page_id: i64) -> Option<Line> {
    let mut text = String::new();
    let mut link_offset = None;
    for child in children {
        let Some(piece) = child.get("text").and_then(Value::as_str) else {
            continue;
        };
        if link_offset.is_none() && link_target(child) == Some(page_id) {
            link_offset = Some(text.chars().count());
        }
        text.push_str(piece);
    }
    link_offset.map(|link_offset| Line { text, link_offset })
}

fn find_line(value: &Value, page_id: i64) -> Option<Line> {
    let children = value.get("content")?.as_array()?;
    if let Some(line) = line_of_block(children, page_id) {
        return Some(line);
    }
    children.iter().find_map(|child| find_line(child, page_id))
}

fn find_text_line(content: &str, page_id: i64) -> Option<Line> {
    let line = content.lines().find(|line| scan_text_page_links(line).contains(&page_id))?;
    Some(Line { text: line.to_string(), link_offset: 0 })
}

fn shorten(line: Line) -> String {
    let text = line.text.split_whitespace().collect::<Vec<_>>().join(" ");
    let total = text.chars().count();
    if total <= SNIPPET_LENGTH {
        return text;
    }
    let start = line.link_offset.saturating_sub(SNIPPET_LEAD).min(total - SNIPPET_LENGTH);
    let body: String = text.chars().skip(start).take(SNIPPET_LENGTH).collect();
    let lead = if start > 0 { "…" } else { "" };
    let tail = if start + SNIPPET_LENGTH < total { "…" } else { "" };
    format!("{lead}{}{tail}", body.trim())
}

pub fn link_snippet(content: &str, page_id: i64) -> String {
    let line = match serde_json::from_str::<Value>(content) {
        Ok(doc) => find_line(&doc, page_id),
        Err(_) => find_text_line(content, page_id),
    };
    line.map(shorten).unwrap_or_default()
}

impl Store {
    pub fn backlinks(&self, page_id: i64, limit: usize) -> Result<Backlinks> {
        self.get_node(page_id)?;
        let needle = format!("page/{page_id}");
        let mut items = Vec::new();
        let mut more = false;
        self.each_text_source(None, &mut |node, content| {
            let links_here = node.kind == "page" && node.id != page_id && content.contains(&needle) && extract_page_links(content).contains(&page_id);
            if !links_here {
                return true;
            }
            if items.len() >= limit {
                more = true;
                return false;
            }
            items.push(Backlink { node: node.clone(), snippet: link_snippet(content, page_id) });
            true
        })?;
        Ok(Backlinks { items, more })
    }
}
