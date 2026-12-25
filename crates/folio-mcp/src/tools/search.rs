use super::{Context, args, search_pages};
use folio_store::{AgentKind, AgentQuery};
use serde_json::Value;

const DEFAULT_LIMIT: i64 = 20;
const MAX_LIMIT: i64 = 100;
const KINDS: [(&str, AgentKind); 4] =
    [("page", AgentKind::Page), ("folder", AgentKind::Folder), ("file", AgentKind::File), ("row", AgentKind::Row)];

fn lowered(text: &str) -> Vec<char> {
    text.chars().map(|c| c.to_lowercase().next().unwrap_or(c)).collect()
}

pub fn find_ignoring_case(haystack: &str, needle: &str) -> Option<usize> {
    let haystack = lowered(haystack);
    let needle = lowered(needle);
    if needle.is_empty() || needle.len() > haystack.len() {
        return None;
    }
    (0..=haystack.len() - needle.len()).find(|start| haystack[*start..*start + needle.len()] == needle[..])
}

pub fn snippet(text: &str, start: usize, width: usize) -> String {
    let chars: Vec<char> = text.chars().map(|c| if c.is_whitespace() { ' ' } else { c }).collect();
    let from = start.saturating_sub(40);
    let to = (start + width).min(chars.len());
    let body: String = chars[from..to].iter().collect();
    let before = if from > 0 { "…" } else { "" };
    let after = if to < chars.len() { "…" } else { "" };
    format!("{before}{}{after}", body.trim())
}

fn kind_of(arguments: &Value) -> Result<Option<AgentKind>, String> {
    let Some(wanted) = args::optional_text(arguments, "kind")? else {
        return Ok(None);
    };
    let found = KINDS.iter().find(|(name, _)| *name == wanted).map(|(_, kind)| Some(*kind));
    found.ok_or_else(|| format!("kind must be one of: {}", KINDS.map(|(name, _)| name).join(", ")))
}

fn query_of<'a>(context: &Context, arguments: &'a Value) -> Result<AgentQuery<'a>, String> {
    let text = args::text(arguments, "query")?.trim();
    if text.is_empty() {
        return Err("query is empty; give a word or phrase to look for".to_string());
    }
    let space_id = args::optional_integer(arguments, "space_id")?;
    if let Some(space_id) = space_id {
        context.store.get_space(space_id)?;
    }
    let limit = args::optional_integer(arguments, "limit")?.unwrap_or(DEFAULT_LIMIT).clamp(1, MAX_LIMIT);
    let offset = args::optional_integer(arguments, "offset")?.unwrap_or(0).max(0);
    Ok(AgentQuery { text, space_id, kind: kind_of(arguments)?, limit, offset })
}

pub fn search(context: &Context, arguments: &Value) -> Result<String, String> {
    let query = query_of(context, arguments)?;
    let results = context.store.search_for_agent(&query)?;
    Ok(search_pages::render(context, &query, &results))
}

#[cfg(test)]
mod tests {
    use super::{find_ignoring_case, snippet};

    #[test]
    fn finds_ignoring_case_by_character() {
        assert_eq!(find_ignoring_case("Ärger und MEHR", "mehr"), Some(10));
        assert_eq!(find_ignoring_case("আমার সোনার বাংলা", "সোনার"), Some(5));
        assert_eq!(find_ignoring_case("abc", "x"), None);
        assert_eq!(find_ignoring_case("abc", ""), None);
    }

    #[test]
    fn snippet_cuts_around_the_match() {
        let text = format!("{}needle{}", "a".repeat(100), "b".repeat(200));
        let cut = snippet(&text, 100, 20);
        assert!(cut.starts_with('…') && cut.ends_with('…'));
        assert!(cut.contains("needle"));
        assert_eq!(snippet("one\ntwo", 0, 50), "one two");
    }
}
