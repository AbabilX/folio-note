use super::{Context, args, doc, text_file};
use folio_store::Node;
use regex::{Regex, RegexBuilder};
use serde_json::Value;

const DEFAULT_LIMIT: i64 = 100;
const MAX_LIMIT: i64 = 1000;
const MAX_LINE_CHARS: usize = 200;

fn matcher(arguments: &Value, query: &str) -> Result<Regex, String> {
    let is_regex = args::optional_bool(arguments, "regex")?.unwrap_or(false);
    let pattern = if is_regex { query.to_string() } else { regex::escape(query) };
    let pattern = if args::optional_bool(arguments, "whole_word")?.unwrap_or(false) { format!(r"\b(?:{pattern})\b") } else { pattern };
    RegexBuilder::new(&pattern)
        .case_insensitive(!args::optional_bool(arguments, "case_sensitive")?.unwrap_or(false))
        .size_limit(1 << 20)
        .build()
        .map_err(|e| format!("the regex could not be read: {e}"))
}

fn body_of(context: &Context, node: &Node, content: &str) -> Option<String> {
    match node.kind.as_str() {
        "page" => doc::to_markdown(content).ok(),
        _ => text_file::load(context, node).ok().map(|(_, text)| text),
    }
}

fn short(line: &str) -> String {
    let mut cut: String = line.trim().chars().take(MAX_LINE_CHARS).collect();
    if line.trim().chars().count() > MAX_LINE_CHARS {
        cut.push('…');
    }
    cut
}

fn counted(count: usize, word: &str, plural: &str) -> String {
    format!("{count} {}", if count == 1 { word } else { plural })
}

pub fn grep(context: &Context, arguments: &Value) -> Result<String, String> {
    let query = args::text(arguments, "query")?;
    if query.is_empty() {
        return Err("query is empty; give a word, phrase or regex to look for".to_string());
    }
    let space_id = args::optional_integer(arguments, "space_id")?;
    if let Some(space_id) = space_id {
        context.store.get_space(space_id)?;
    }
    let limit = args::optional_integer(arguments, "limit")?.unwrap_or(DEFAULT_LIMIT).clamp(1, MAX_LIMIT) as usize;
    let found = matcher(arguments, query)?;
    let values = context.store.row_values(space_id)?;
    let (mut total, mut items, mut shown) = (0, 0, Vec::new());
    context.store.each_text_source(space_id, &mut |node, content| {
        let before = total;
        let mut add = |hit: String| {
            total += 1;
            if shown.len() < limit {
                shown.push(hit);
            }
        };
        let body = body_of(context, node, content).unwrap_or_default();
        for (index, line) in body.lines().enumerate().filter(|(_, line)| found.is_match(line)) {
            add(format!("{} · {} · {} · line {}: {}", node.id, node.kind, node.title, index + 1, short(line)));
        }
        for held in values.get(&node.id).into_iter().flatten().filter(|held| found.is_match(&held.value)) {
            add(format!("{} · row · {} · {}: {}", node.id, node.title, held.field, short(&held.value)));
        }
        items += usize::from(total > before);
        true
    })?;
    let mut out = format!("{} in {} for \"{query}\"", counted(total, "match", "matches"), counted(items, "item", "items"));
    if total > shown.len() {
        out.push_str(&format!(" (showing the first {})", shown.len()));
    }
    for line in shown {
        out.push('\n');
        out.push_str(&line);
    }
    Ok(out)
}
