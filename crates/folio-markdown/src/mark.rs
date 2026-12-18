use crate::colors::allowed_color;
use serde_json::{Value, json};

#[derive(Clone, Debug, PartialEq)]
pub enum Mark {
    Link { href: String, title: Option<String> },
    Bold,
    Code,
    Italic,
    Strike,
    Underline,
    Highlight { color: Option<String> },
    TextColor { color: String },
}

impl Mark {
    pub fn rank(&self) -> usize {
        match self {
            Mark::Link { .. } => 0,
            Mark::Bold => 1,
            Mark::Code => 2,
            Mark::Italic => 3,
            Mark::Strike => 4,
            Mark::Underline => 5,
            Mark::Highlight { .. } => 6,
            Mark::TextColor { .. } => 7,
        }
    }

    pub fn html_tag(&self) -> Option<&'static str> {
        match self {
            Mark::Underline => Some("u"),
            Mark::Highlight { color: Some(_) } => Some("mark"),
            Mark::TextColor { .. } => Some("span"),
            _ => None,
        }
    }

    pub fn to_json(&self) -> Value {
        match self {
            Mark::Link { href, title } => json!({
                "type": "link",
                "attrs": {"href": href, "target": "_blank", "rel": "noopener noreferrer nofollow", "class": null, "title": title},
            }),
            Mark::Bold => json!({"type": "bold"}),
            Mark::Code => json!({"type": "code"}),
            Mark::Italic => json!({"type": "italic"}),
            Mark::Strike => json!({"type": "strike"}),
            Mark::Underline => json!({"type": "underline"}),
            Mark::Highlight { color } => json!({"type": "highlight", "attrs": {"color": color}}),
            Mark::TextColor { color } => json!({"type": "textColor", "attrs": {"color": color}}),
        }
    }

    pub fn from_json(value: &Value) -> Option<Mark> {
        let color = allowed_color(value["attrs"]["color"].as_str());
        let mark = match value.get("type")?.as_str()? {
            "link" => Mark::Link {
                href: value["attrs"]["href"].as_str().unwrap_or("").to_string(),
                title: value["attrs"]["title"].as_str().filter(|title| !title.is_empty()).map(String::from),
            },
            "bold" => Mark::Bold,
            "code" => Mark::Code,
            "italic" => Mark::Italic,
            "strike" => Mark::Strike,
            "underline" => Mark::Underline,
            "highlight" => Mark::Highlight { color },
            "textColor" => Mark::TextColor { color: color? },
            _ => return None,
        };
        Some(mark)
    }
}

pub fn sorted_marks(marks: &[Mark]) -> Vec<Mark> {
    let mut unique: Vec<Mark> = Vec::new();
    for mark in marks {
        if !unique.iter().any(|kept| kept.rank() == mark.rank()) {
            unique.push(mark.clone());
        }
    }
    unique.sort_by_key(Mark::rank);
    unique
}
