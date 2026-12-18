use super::{Context, args, doc, outline, search_pages};
use serde_json::Value;

const DEFAULT_LIMIT: i64 = 20;
const MAX_LIMIT: i64 = 100;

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

fn describe(node: &folio_store::Node, text: &str, query: &str) -> Option<String> {
    let label = format!("{} (space {})", outline::node_label(node), node.space_id);
    match find_ignoring_case(text, query) {
        Some(start) => Some(format!("{label}\n    {}", snippet(text, start, 100))),
        None if find_ignoring_case(&node.title, query).is_some() => {
            let preview = snippet(text, 0, 80);
            Some(if preview.is_empty() { label } else { format!("{label}\n    {preview}") })
        }
        None => None,
    }
}

pub fn search(context: &Context, arguments: &Value) -> Result<String, String> {
    let query = args::text(arguments, "query")?.trim();
    if query.is_empty() {
        return Err("query is empty; give a word or phrase to look for".to_string());
    }
    let space_id = args::optional_integer(arguments, "space_id")?;
    if let Some(space_id) = space_id {
        context.store.get_space(space_id)?;
    }
    let limit = args::optional_integer(arguments, "limit")?.unwrap_or(DEFAULT_LIMIT).clamp(1, MAX_LIMIT);
    let results = match search_pages::ranked_results(context, query, space_id, limit) {
        Some(results) => results,
        None => substring_results(context, query, space_id, limit)?,
    };
    if results.is_empty() {
        return Ok(format!("No matches for \"{query}\"."));
    }
    Ok(format!("Results for \"{query}\":\n{}", results.join("\n")))
}

fn substring_results(context: &Context, query: &str, space_id: Option<i64>, limit: i64) -> Result<Vec<String>, String> {
    let mut results = Vec::new();
    for candidate in context.store.search_nodes(query, space_id)? {
        let text = doc::to_text(&candidate.content)?;
        if let Some(result) = describe(&candidate.node, &text, query) {
            results.push(result);
        }
        if results.len() as i64 >= limit {
            break;
        }
    }
    Ok(results)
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
