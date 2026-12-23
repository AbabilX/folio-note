use super::task_date_find::{InlineText, first_date, inline_text};
use serde_json::{Value, json};

fn inlines(paragraph: &mut Value) -> &mut Vec<Value> {
    if !paragraph["content"].is_array() {
        paragraph["content"] = json!([]);
    }
    paragraph["content"].as_array_mut().expect("content was just made an array")
}

fn replace_range(paragraph: &mut Value, from: usize, to: usize, replacement: &str) {
    let mut start = 0;
    for inline in inlines(paragraph) {
        let Some(value) = inline["text"].as_str() else {
            start += 1;
            continue;
        };
        let chars: Vec<char> = value.chars().collect();
        let end = start + chars.len();
        if start < to && end > from {
            let mut next: String = chars[..from.saturating_sub(start)].iter().collect();
            if start <= from {
                next.push_str(replacement);
            }
            next.extend(&chars[to.min(end) - start..]);
            inline["text"] = json!(next);
        }
        start = end;
    }
    inlines(paragraph).retain(|inline| inline["text"].as_str() != Some(""));
}

fn append(paragraph: &mut Value, text: &InlineText, date: &str) {
    let joined = text.searched.last().is_none_or(|last| last.is_whitespace());
    let added = if joined { format!("@{date}") } else { format!(" @{date}") };
    let content = inlines(paragraph);
    match content.last_mut() {
        Some(last) if last["marks"].is_null() && last["text"].is_string() => {
            let longer = format!("{}{added}", last["text"].as_str().unwrap_or_default());
            last["text"] = json!(longer);
        }
        _ => content.push(json!({ "type": "text", "text": added })),
    }
}

fn with_its_space(text: &InlineText, from: usize, to: usize) -> (usize, usize) {
    let before = from.checked_sub(1).map(|at| text.shown[at]);
    let after = text.shown.get(to).copied();
    match (before, after) {
        (Some(' '), None | Some(' ')) => (from - 1, to),
        (None, Some(' ')) => (from, to + 1),
        _ => (from, to),
    }
}

pub fn set_date(paragraph: &mut Value, date: Option<&str>) {
    let text = inline_text(paragraph);
    match (first_date(&text), date) {
        (Some(found), Some(date)) => replace_range(paragraph, found.from, found.to, &format!("@{date}")),
        (Some(found), None) => {
            let (from, to) = with_its_space(&text, found.from, found.to);
            replace_range(paragraph, from, to, "");
        }
        (None, Some(date)) => append(paragraph, &text, date),
        (None, None) => {}
    }
}
