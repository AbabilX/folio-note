use super::Result;
use super::property_rules::{is_hidden, key_of};
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};

pub const MAX_FIELDS: usize = 50;
pub const MAX_VIEWS: usize = 30;
const MAX_OPTIONS: usize = 100;
const MAX_NAME_CHARS: usize = 60;
const MAX_OPTION_NAME_CHARS: usize = 40;
const MAX_OPTION_ID: i64 = 9_007_199_254_740_991;
const MAX_CONFIG_CHARS: usize = 20_000;
const FIELD_KINDS: [&str; 7] = ["text", "number", "select", "multi_select", "date", "checkbox", "url"];
const VIEW_KINDS: [&str; 5] = ["table", "board", "calendar", "gallery", "list"];
const OPTION_COLORS: [&str; 8] = ["gray", "brown", "orange", "yellow", "green", "blue", "purple", "red"];

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct FieldOption {
    pub id: i64,
    pub name: String,
    pub color: String,
}

fn known_kind(kinds: &[&'static str], value: &str, what: &str) -> Result<&'static str> {
    let found = kinds.iter().find(|kind| **kind == value);
    found.copied().ok_or_else(|| format!("{what} must be one of: {}", kinds.join(", ")))
}

pub fn field_kind(value: &str) -> Result<&'static str> {
    known_kind(&FIELD_KINDS, value, "a field kind")
}

pub fn view_kind(value: &str) -> Result<&'static str> {
    known_kind(&VIEW_KINDS, value, "a view kind")
}

pub fn has_options(kind: &str) -> bool {
    matches!(kind, "select" | "multi_select")
}

fn shapes_letters_or_emoji(c: char) -> bool {
    matches!(c, '\u{200C}' | '\u{200D}' | '\u{FE00}'..='\u{FE0F}' | '\u{E0020}'..='\u{E007F}')
}

fn clean_name(value: &str, max: usize, what: &str) -> Result<String> {
    if value.chars().any(|c| is_hidden(c) && !shapes_letters_or_emoji(c)) {
        return Err(format!("{what} cannot contain line breaks or hidden characters"));
    }
    let name = value.split_whitespace().collect::<Vec<_>>().join(" ");
    if name.chars().all(|c| c == ' ' || is_hidden(c)) {
        return Err(format!("{what} cannot be empty"));
    }
    if name.chars().count() > max {
        return Err(format!("{what} can be {max} characters at most"));
    }
    Ok(name)
}

pub fn field_name(value: &str) -> Result<String> {
    clean_name(value, MAX_NAME_CHARS, "a field name")
}

pub fn view_name(value: &str) -> Result<String> {
    clean_name(value, MAX_NAME_CHARS, "a view name")
}

pub fn option_name(value: &str) -> Result<String> {
    clean_name(value, MAX_OPTION_NAME_CHARS, "an option name")
}

fn clean_option(option: &FieldOption, earlier: &[FieldOption]) -> Result<FieldOption> {
    if earlier.len() == MAX_OPTIONS {
        return Err(format!("a field can have at most {MAX_OPTIONS} options"));
    }
    let name = option_name(&option.name)?;
    if !(1..=MAX_OPTION_ID).contains(&option.id) || earlier.iter().any(|other| other.id == option.id) {
        return Err("every option needs its own id".to_string());
    }
    if !OPTION_COLORS.contains(&option.color.as_str()) {
        return Err(format!("an option colour must be one of: {}", OPTION_COLORS.join(", ")));
    }
    let key = key_of(&name);
    if earlier.iter().any(|other| key_of(&other.name) == key) {
        return Err("two options cannot have the same name".to_string());
    }
    Ok(FieldOption { name, ..option.clone() })
}

pub fn options(kind: &str, values: &[FieldOption]) -> Result<Vec<FieldOption>> {
    if !has_options(kind) && !values.is_empty() {
        return Err("only a select field has options".to_string());
    }
    let mut kept = Vec::new();
    for value in values {
        kept.push(clean_option(value, &kept)?);
    }
    Ok(kept)
}

pub fn usable_options(kind: &str, values: &[FieldOption]) -> Vec<FieldOption> {
    let mut kept = Vec::new();
    if has_options(kind) {
        for value in values {
            kept.extend(clean_option(value, &kept).ok());
        }
    }
    kept
}

pub fn view_config(config: &str) -> Result<()> {
    if config.chars().count() > MAX_CONFIG_CHARS {
        return Err(format!("view settings can be {MAX_CONFIG_CHARS} characters at most"));
    }
    let parsed: serde_json::Result<Map<String, Value>> = serde_json::from_str(config);
    parsed.map(|_| ()).map_err(|_| "view settings must be a JSON object".to_string())
}
