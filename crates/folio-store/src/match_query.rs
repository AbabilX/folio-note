const MAX_TERMS: usize = 16;
const MAX_QUERY_CHARS: usize = 200;

fn is_searchable(term: &str) -> bool {
    term.chars().any(char::is_alphanumeric)
}

pub(super) fn quoted(term: &str) -> String {
    format!("\"{}\"", term.replace('"', "\"\""))
}

pub(super) fn has_number(term: &str) -> bool {
    term.chars().any(char::is_numeric)
}

fn quoted_terms(query: &str) -> Vec<String> {
    let short_query: String = query.chars().take(MAX_QUERY_CHARS).collect();
    short_query.split_whitespace().filter(|term| is_searchable(term)).take(MAX_TERMS).map(quoted).collect()
}

pub(super) struct LastWordExact {
    pub in_title: String,
    pub number_anywhere: String,
}

pub(super) fn last_word_exact(query: &str) -> Option<LastWordExact> {
    let last = quoted_terms(query).pop()?;
    let in_title = format!("title : {last}");
    let number_anywhere = if has_number(&last) { last } else { in_title.clone() };
    Some(LastWordExact { in_title, number_anywhere })
}

pub fn match_expression(query: &str) -> Option<String> {
    let terms = quoted_terms(query);
    if terms.is_empty() { None } else { Some(format!("{}*", terms.join(" "))) }
}
