use super::property_rules;
use super::task_doc::blocks;
use serde_json::Value;

const DATE_CHARS: usize = 10;
const BEFORE_REFUSED: &str = "_.@/\\:#=?&%+-";

pub struct InlineText {
    pub shown: Vec<char>,
    pub searched: Vec<char>,
}

pub struct FoundDate {
    pub from: usize,
    pub to: usize,
    pub date: String,
}

fn is_code_or_link(inline: &Value) -> bool {
    let marks = inline["marks"].as_array().map(Vec::as_slice).unwrap_or_default();
    marks.iter().any(|mark| matches!(mark["type"].as_str(), Some("code" | "link")))
}

pub fn inline_text(paragraph: &Value) -> InlineText {
    let mut text = InlineText { shown: Vec::new(), searched: Vec::new() };
    for inline in blocks(paragraph) {
        let Some(value) = inline["text"].as_str() else {
            text.shown.push('\n');
            text.searched.push('\n');
            continue;
        };
        text.shown.extend(value.chars());
        let hidden = is_code_or_link(inline);
        text.searched.extend(value.chars().map(|c| if hidden { 'x' } else { c }));
    }
    text
}

fn is_word(c: char) -> bool {
    c.is_alphanumeric() || matches!(c, '\u{0300}'..='\u{036F}' | '\u{0981}'..='\u{09E3}' | '\u{09FE}')
}

fn date_at(chars: &[char], from: usize) -> Option<FoundDate> {
    let to = from + 1 + DATE_CHARS;
    if chars[from] != '@' || to > chars.len() {
        return None;
    }
    let bad_before = from > 0 && (is_word(chars[from - 1]) || BEFORE_REFUSED.contains(chars[from - 1]));
    let bad_after = match chars.get(to) {
        Some('-') => chars.get(to + 1).is_some_and(char::is_ascii_digit),
        Some(&next) => is_word(next) || next == '_' || next == '@',
        None => false,
    };
    if bad_before || bad_after {
        return None;
    }
    let written: String = chars[from + 1..to].iter().collect();
    let date = property_rules::date(&written).ok().flatten()?;
    Some(FoundDate { from, to, date })
}

pub fn first_date(text: &InlineText) -> Option<FoundDate> {
    (0..text.searched.len()).find_map(|from| date_at(&text.searched, from))
}

pub fn block_date(block: &Value) -> Option<String> {
    first_date(&inline_text(block)).map(|found| found.date)
}
