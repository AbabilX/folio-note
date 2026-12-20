use super::{Result, Store, db_err};
use serde::Serialize;
use serde_json::Value;
use std::collections::HashSet;

const PAGE_LINK_PREFIXES: [&str; 2] = ["folio://page/", "cairn://page/"];

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct MapNode {
    pub id: i64,
    pub space_id: i64,
    pub parent_id: Option<i64>,
    pub kind: String,
    pub title: String,
    pub icon: String,
    pub attachment_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct MapEdge {
    pub source: i64,
    pub target: i64,
    pub kind: String,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct FileMap {
    pub nodes: Vec<MapNode>,
    pub edges: Vec<MapEdge>,
}

fn parse_positive_id(raw: &str) -> Option<i64> {
    let bytes = raw.as_bytes();
    if bytes.is_empty() || !matches!(bytes[0], b'1'..=b'9') {
        return None;
    }
    if !bytes.iter().all(u8::is_ascii_digit) {
        return None;
    }
    raw.parse::<i64>().ok().filter(|id| *id > 0)
}

pub(crate) fn parse_exact_page_href(href: &str) -> Option<i64> {
    let trimmed = href.trim();
    for prefix in PAGE_LINK_PREFIXES {
        if let Some(rest) = trimmed.strip_prefix(prefix) {
            return parse_positive_id(rest);
        }
    }
    None
}

fn extract_from_json(root: &Value) -> Vec<i64> {
    let mut links = Vec::new();
    let mut stack = vec![root];
    while let Some(value) = stack.pop() {
        match value {
            Value::Array(items) => stack.extend(items.iter().rev()),
            Value::Object(map) => {
                if map.get("type").and_then(Value::as_str) == Some("link") {
                    if let Some(href) = map
                        .get("attrs")
                        .and_then(|attrs| attrs.get("href"))
                        .and_then(Value::as_str)
                    {
                        if let Some(id) = parse_exact_page_href(href) {
                            links.push(id);
                        }
                    }
                }
                for child in map.values() {
                    if child.is_array() || child.is_object() {
                        stack.push(child);
                    }
                }
            }
            _ => {}
        }
    }
    links
}

fn has_invalid_boundary(rest: &str) -> bool {
    let mut chars = rest.chars();
    let Some(first) = chars.next() else {
        return false;
    };
    if first.is_ascii_alphanumeric() || matches!(first, '/' | '?' | '#' | '_' | '-') {
        return true;
    }
    first == '.' && chars.next().is_some_and(|next| next.is_ascii_digit())
}

pub(crate) fn scan_text_page_links(text: &str) -> Vec<i64> {
    let mut links = Vec::new();
    let mut cursor = 0;
    while cursor < text.len() {
        let slice = &text[cursor..];
        let found = PAGE_LINK_PREFIXES
            .iter()
            .filter_map(|prefix| slice.find(prefix).map(|pos| (pos, prefix.len())))
            .min_by_key(|(pos, _)| *pos);
        let Some((offset, prefix_len)) = found else {
            break;
        };
        let after_prefix = &slice[offset + prefix_len..];
        let digits_len = after_prefix
            .bytes()
            .take_while(u8::is_ascii_digit)
            .count();
        let digits = &after_prefix[..digits_len];
        let remainder = &after_prefix[digits_len..];
        if !has_invalid_boundary(remainder) {
            if let Some(id) = parse_positive_id(digits) {
                links.push(id);
            }
        }
        cursor += offset + prefix_len + digits_len;
    }
    links
}

pub fn extract_page_links(content: &str) -> Vec<i64> {
    if content.trim().is_empty() {
        return Vec::new();
    }
    match serde_json::from_str::<Value>(content) {
        Ok(doc) => extract_from_json(&doc),
        Err(_) => scan_text_page_links(content),
    }
}

impl Store {
    pub fn get_file_map(&self, space_id: Option<i64>) -> Result<FileMap> {
        let sql = "SELECT id, space_id, parent_id, kind, title, icon, attachment_id, content
                   FROM nodes
                   WHERE trashed_at IS NULL AND (?1 IS NULL OR space_id = ?1)
                   ORDER BY position, id";
        let mut statement = self.conn.prepare(sql).map_err(db_err)?;
        let rows = statement
            .query_map([space_id], |row| {
                let node = MapNode {
                    id: row.get(0)?,
                    space_id: row.get(1)?,
                    parent_id: row.get(2)?,
                    kind: row.get(3)?,
                    title: row.get(4)?,
                    icon: row.get(5)?,
                    attachment_id: row.get(6)?,
                };
                let content: String = row.get(7)?;
                Ok((node, content))
            })
            .map_err(db_err)?;
        let entries = rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)?;
        let visible_ids: HashSet<i64> = entries.iter().map(|(node, _)| node.id).collect();
        let mut nodes = Vec::with_capacity(entries.len());
        let mut edges = Vec::new();
        for (node, content) in entries {
            if let Some(parent_id) = node.parent_id {
                if parent_id != node.id && visible_ids.contains(&parent_id) {
                    edges.push(MapEdge {
                        source: parent_id,
                        target: node.id,
                        kind: "folder".to_string(),
                    });
                }
            }
            if node.kind == "page" {
                let mut seen = HashSet::new();
                for target in extract_page_links(&content) {
                    if target != node.id && visible_ids.contains(&target) && seen.insert(target) {
                        edges.push(MapEdge {
                            source: node.id,
                            target,
                            kind: "link".to_string(),
                        });
                    }
                }
            }
            nodes.push(node);
        }
        Ok(FileMap { nodes, edges })
    }
}
