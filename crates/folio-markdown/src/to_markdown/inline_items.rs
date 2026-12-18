use crate::mark::Mark;
use crate::node;
use serde_json::Value;

pub enum Item {
    Text { text: String, marks: Vec<Mark>, code: bool },
    Math(String),
    Break,
}

impl Item {
    pub fn marks(&self) -> Option<&[Mark]> {
        match self {
            Item::Text { marks, .. } => Some(marks),
            Item::Math(_) => Some(&[]),
            Item::Break => None,
        }
    }
}

pub fn collect_items(nodes: &[Value]) -> Vec<Item> {
    let mut items: Vec<Item> = Vec::new();
    for inline in nodes {
        match node::kind(inline) {
            "hardBreak" => items.push(Item::Break),
            "mathInline" => items.push(Item::Math(node::attr_str(inline, "latex").unwrap_or("").trim().to_string())),
            _ => {}
        }
        if node::kind(inline) != "text" {
            continue;
        }
        let text = node::text_value(inline);
        if text.is_empty() {
            continue;
        }
        let all_marks = node::marks_of(inline);
        let code = all_marks.contains(&Mark::Code);
        let marks: Vec<Mark> = all_marks.into_iter().filter(|mark| *mark != Mark::Code).collect();
        match items.last_mut() {
            Some(Item::Text { text: last_text, marks: last_marks, code: last_code }) if *last_marks == marks && *last_code == code => {
                last_text.push_str(text)
            }
            _ => items.push(Item::Text { text: text.to_string(), marks, code }),
        }
    }
    items
}

pub fn next_marks(items: &[Item], index: usize) -> &[Mark] {
    items[index + 1..].iter().find_map(Item::marks).unwrap_or(&[])
}

pub fn run_length(items: &[Item], index: usize, mark: &Mark) -> usize {
    items[index..]
        .iter()
        .filter_map(Item::marks)
        .take_while(|marks| marks.contains(mark))
        .count()
}
