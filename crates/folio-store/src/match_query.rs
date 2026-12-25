const MAX_TERMS: usize = 16;
const MAX_QUERY_CHARS: usize = 200;

fn is_searchable(term: &str) -> bool {
    term.chars().any(char::is_alphanumeric)
}

pub(super) fn quoted(term: &str) -> String {
    format!("\"{}\"", term.replace('"', "\"\""))
}

pub fn match_expression(query: &str) -> Option<String> {
    let short_query: String = query.chars().take(MAX_QUERY_CHARS).collect();
    let terms: Vec<String> = short_query
        .split_whitespace()
        .filter(|term| is_searchable(term))
        .take(MAX_TERMS)
        .map(quoted)
        .collect();
    if terms.is_empty() { None } else { Some(format!("{}*", terms.join(" "))) }
}
