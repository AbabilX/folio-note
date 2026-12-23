use super::Result;
use super::calendar::is_valid_date;

const MAX_TAGS: usize = 20;
const MAX_TAG_CHARS: usize = 40;
const MAX_URL_CHARS: usize = 2000;
const HASANT: char = '\u{09CD}';
const BAD_TAG: &str = "a tag cannot contain commas, line breaks or hidden characters";
const BAD_URL: &str = "url must be an http or https link without spaces, 2000 characters at most";

pub struct Tag {
    pub key: String,
    pub text: String,
}

fn compose_bangla(text: &str) -> String {
    text.replace("\u{09C7}\u{09BE}", "\u{09CB}")
        .replace("\u{09C7}\u{09D7}", "\u{09CC}")
        .replace('\u{09DC}', "\u{09A1}\u{09BC}")
        .replace('\u{09DD}', "\u{09A2}\u{09BC}")
        .replace('\u{09DF}', "\u{09AF}\u{09BC}")
}

pub fn is_hidden(c: char) -> bool {
    c.is_control()
        || matches!(c,
            '\u{00AD}' | '\u{034F}' | '\u{061C}' | '\u{115F}' | '\u{1160}' | '\u{17B4}' | '\u{17B5}'
            | '\u{180B}'..='\u{180F}' | '\u{200B}'..='\u{200F}' | '\u{2028}'..='\u{202E}' | '\u{2060}'..='\u{206F}'
            | '\u{2800}' | '\u{3164}' | '\u{FE00}'..='\u{FE0F}' | '\u{FEFF}' | '\u{FFA0}' | '\u{FFF0}'..='\u{FFFB}'
            | '\u{1BCA0}'..='\u{1BCA3}' | '\u{1D173}'..='\u{1D17A}' | '\u{E0000}'..='\u{E0FFF}')
}

fn is_bangla_consonant(c: char) -> bool {
    matches!(c, '\u{0995}'..='\u{09B9}' | '\u{09DC}'..='\u{09DF}' | '\u{09F0}' | '\u{09F1}')
}

fn can_carry_a_joiner(c: char) -> bool {
    is_bangla_consonant(c) || matches!(c, '\u{0985}' | '\u{098F}' | '\u{09BC}')
}

fn shapes_bangla(characters: &[char], index: usize) -> bool {
    let at = |offset: isize| index.checked_add_signed(offset).and_then(|found| characters.get(found)).copied();
    let is_joiner = matches!(characters[index], '\u{200C}' | '\u{200D}');
    let after_hasant = at(-1) == Some(HASANT) && at(-2).is_some_and(can_carry_a_joiner) && at(1).is_some_and(is_bangla_consonant);
    let before_hasant = at(-1).is_some_and(can_carry_a_joiner) && at(1) == Some(HASANT) && at(2).is_some_and(is_bangla_consonant);
    is_joiner && (after_hasant || before_hasant)
}

fn has_refused_character(text: &str) -> bool {
    let characters: Vec<char> = text.chars().collect();
    (0..characters.len()).any(|index| {
        let c = characters[index];
        c == ',' || (is_hidden(c) && !shapes_bangla(&characters, index))
    })
}

pub fn key_of(text: &str) -> String {
    compose_bangla(&text.to_lowercase())
}

fn collapsed(text: &str) -> String {
    text.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn sized_tag(text: String) -> Result<Tag> {
    if text.is_empty() {
        return Err("a tag cannot be empty".to_string());
    }
    if text.chars().count() > MAX_TAG_CHARS {
        return Err(format!("a tag can be {MAX_TAG_CHARS} characters at most"));
    }
    Ok(Tag { key: key_of(&text), text })
}

fn stored_tag(value: &str) -> Result<Tag> {
    if has_refused_character(value) || collapsed(value) != value {
        return Err(BAD_TAG.to_string());
    }
    sized_tag(value.to_string())
}

pub fn tag(value: &str) -> Result<Tag> {
    if has_refused_character(value) {
        return Err(BAD_TAG.to_string());
    }
    let trimmed = value.trim();
    let without_hash = trimmed.strip_prefix('#').unwrap_or(trimmed);
    sized_tag(collapsed(without_hash))
}

pub fn usable_tags(values: &[String]) -> Vec<String> {
    let mut kept: Vec<Tag> = Vec::new();
    for next in values.iter().filter_map(|value| stored_tag(value).ok()) {
        if kept.len() < MAX_TAGS && !kept.iter().any(|earlier| earlier.key == next.key) {
            kept.push(next);
        }
    }
    kept.into_iter().map(|item| item.text).collect()
}

pub fn tags(values: &[String], current: &[String]) -> Result<Vec<String>> {
    let mut kept: Vec<Tag> = Vec::new();
    for value in values {
        let next = match stored_tag(value) {
            Ok(unchanged) if current.contains(value) => unchanged,
            _ => tag(value)?,
        };
        if kept.iter().any(|earlier| earlier.key == next.key) {
            continue;
        }
        if kept.len() == MAX_TAGS {
            return Err(format!("a page can have at most {MAX_TAGS} tags"));
        }
        kept.push(next);
    }
    Ok(kept.into_iter().map(|item| item.text).collect())
}

pub fn status(value: &str) -> Result<String> {
    match value {
        "" | "todo" | "doing" | "done" => Ok(value.to_string()),
        _ => Err("status must be todo, doing, done or empty".to_string()),
    }
}

pub fn date(value: &str) -> Result<Option<String>> {
    if value.is_empty() {
        return Ok(None);
    }
    let year_in_range = ("1900".."3000").contains(&value);
    if !is_valid_date(value) || !year_in_range {
        return Err("date must be a real day like 2026-12-20, from 1900 to 2999".to_string());
    }
    Ok(Some(value.to_string()))
}

fn has_web_host(url: &str) -> bool {
    let lower = url.to_ascii_lowercase();
    let Some(rest) = lower.strip_prefix("https://").or_else(|| lower.strip_prefix("http://")) else {
        return false;
    };
    let authority = rest.split(['/', '?', '#']).next().unwrap_or("");
    let host = authority.rsplit('@').next().unwrap_or("");
    !host.is_empty() && !host.starts_with(':')
}

pub fn url(value: &str) -> Result<Option<String>> {
    if value.is_empty() {
        return Ok(None);
    }
    let unsafe_text = value.chars().any(|c| c.is_whitespace() || is_hidden(c));
    if unsafe_text || value.chars().count() > MAX_URL_CHARS || !has_web_host(value) {
        return Err(BAD_URL.to_string());
    }
    Ok(Some(value.to_string()))
}
