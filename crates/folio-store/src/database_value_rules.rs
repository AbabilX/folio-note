use super::database_rules::FieldOption;
use super::{Result, property_rules};

const MAX_TEXT_CHARS: usize = 2000;
const MAX_WHOLE_DIGITS: usize = 15;
const MAX_FRACTION_DIGITS: usize = 10;

fn turns_text_around(c: char) -> bool {
    matches!(c, '\u{202A}'..='\u{202E}' | '\u{2066}'..='\u{2069}')
}

fn text(value: &str) -> Result<Option<String>> {
    if value.trim().is_empty() {
        return Ok(None);
    }
    if value.chars().any(|c| (c.is_control() && c != '\n') || turns_text_around(c)) {
        return Err("text cannot contain hidden control characters".to_string());
    }
    if value.chars().count() > MAX_TEXT_CHARS {
        return Err(format!("text can be {MAX_TEXT_CHARS} characters at most"));
    }
    Ok(Some(value.to_string()))
}

fn plain_decimal(value: &str) -> Option<String> {
    let digits = value.strip_prefix('-').unwrap_or(value);
    let (whole, fraction) = digits.split_once('.').unwrap_or((digits, ""));
    let only_digits = whole.bytes().chain(fraction.bytes()).all(|byte| byte.is_ascii_digit());
    let fits = whole.len() <= MAX_WHOLE_DIGITS && fraction.len() <= MAX_FRACTION_DIGITS;
    if !only_digits || !fits || (whole.is_empty() && fraction.is_empty()) {
        return None;
    }
    let whole = match whole.trim_start_matches('0') {
        "" => "0",
        rest => rest,
    };
    let number = match fraction.trim_end_matches('0') {
        "" => whole.to_string(),
        rest => format!("{whole}.{rest}"),
    };
    let is_negative = value.starts_with('-') && number != "0";
    Some(if is_negative { format!("-{number}") } else { number })
}

fn number(value: &str) -> Result<Option<String>> {
    let trimmed = value.trim();
    if trimmed.is_empty() {
        return Ok(None);
    }
    let refused = format!("a number looks like -12.5, with at most {MAX_WHOLE_DIGITS} digits before and {MAX_FRACTION_DIGITS} after the point");
    plain_decimal(trimmed).map(Some).ok_or(refused)
}

fn option_list(ids: &[i64]) -> Option<String> {
    let texts: Vec<String> = ids.iter().map(i64::to_string).collect();
    (!texts.is_empty()).then(|| format!("[{}]", texts.join(",")))
}

fn parsed_option_list(value: &str) -> Result<Vec<i64>> {
    serde_json::from_str(value).map_err(|_| "this must be a list of option ids like [1,2]".to_string())
}

fn is_option(options: &[FieldOption], id: i64) -> bool {
    options.iter().any(|option| option.id == id)
}

fn known_ids_once(options: &[FieldOption], ids: &[i64]) -> Vec<i64> {
    let mut kept = Vec::new();
    for id in ids {
        if is_option(options, *id) && !kept.contains(id) {
            kept.push(*id);
        }
    }
    kept
}

fn select(options: &[FieldOption], value: &str) -> Result<Option<String>> {
    if value.is_empty() {
        return Ok(None);
    }
    if !options.iter().any(|option| option.id.to_string() == value) {
        return Err("this option does not exist in the field".to_string());
    }
    Ok(Some(value.to_string()))
}

fn multi_select(options: &[FieldOption], value: &str) -> Result<Option<String>> {
    if value.is_empty() {
        return Ok(None);
    }
    let ids = parsed_option_list(value)?;
    if ids.iter().any(|id| !is_option(options, *id)) {
        return Err("this option does not exist in the field".to_string());
    }
    Ok(option_list(&known_ids_once(options, &ids)))
}

fn checkbox(value: &str) -> Result<Option<String>> {
    match value {
        "" => Ok(None),
        "1" => Ok(Some("1".to_string())),
        _ => Err("a checkbox is 1 or empty".to_string()),
    }
}

pub fn stored_value(kind: &str, options: &[FieldOption], value: &str) -> Result<Option<String>> {
    match kind {
        "text" => text(value),
        "number" => number(value),
        "select" => select(options, value),
        "multi_select" => multi_select(options, value),
        "date" => property_rules::date(value),
        "checkbox" => checkbox(value),
        "url" => property_rules::url(value),
        _ => Err(format!("unknown field kind: {kind}")),
    }
}

pub fn usable_value(kind: &str, options: &[FieldOption], value: &str) -> Option<String> {
    if kind == "multi_select" {
        let ids = parsed_option_list(value).ok()?;
        return option_list(&known_ids_once(options, &ids));
    }
    stored_value(kind, options, value).ok().flatten()
}
