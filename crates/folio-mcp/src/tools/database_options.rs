use super::database_names::shaped;
use folio_store::{FieldOption, now_millis};

const COLORS: [&str; 8] = ["blue", "green", "yellow", "orange", "red", "purple", "brown", "gray"];

pub fn position_of(options: &[FieldOption], name: &str) -> Option<usize> {
    let wanted = shaped(name);
    options.iter().position(|option| shaped(&option.name) == wanted)
}

pub fn highest_id(options: &[FieldOption]) -> i64 {
    options.iter().map(|option| option.id).max().unwrap_or(0)
}

pub fn push_option(options: &mut Vec<FieldOption>, name: &str, taken: i64) -> i64 {
    let id = (highest_id(options).max(taken) + 1).max(now_millis() / 1000);
    let unused = COLORS.iter().find(|color| !options.iter().any(|option| option.color == **color));
    let color = unused.copied().unwrap_or(COLORS[options.len() % COLORS.len()]);
    options.push(FieldOption { id, name: name.to_string(), color: color.to_string() });
    id
}
