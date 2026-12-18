use super::{Context, outline};

const MATCH_START: char = '\u{1}';
const MATCH_END: char = '\u{2}';

fn plain_snippet(snippet: &str) -> String {
    let without_marks: String = snippet.chars().filter(|c| *c != MATCH_START && *c != MATCH_END).collect();
    without_marks.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn label(node: &folio_store::Node) -> String {
    format!("{} (space {})", outline::node_label(node), node.space_id)
}

fn describe_page(context: &Context, found: &folio_store::TextMatch) -> Option<String> {
    let node = context.store.get_node(found.node_id).ok()?;
    let snippet = plain_snippet(&found.snippet);
    Some(if snippet.is_empty() { label(&node) } else { format!("{}\n    {snippet}", label(&node)) })
}

pub fn ranked_results(context: &Context, query: &str, space_id: Option<i64>, limit: i64) -> Option<Vec<String>> {
    let pages = context.store.search_text(query, space_id, limit, 0).ok()?;
    if pages.is_empty() {
        return None;
    }
    let mut results: Vec<String> = pages.iter().filter_map(|found| describe_page(context, found)).collect();
    let others = context.store.search_folder_and_file_titles(query, space_id).unwrap_or_default();
    results.extend(others.iter().map(label));
    results.truncate(limit as usize);
    Some(results)
}

#[cfg(test)]
mod tests {
    use super::plain_snippet;

    #[test]
    fn snippet_loses_its_match_marks_and_line_breaks() {
        assert_eq!(plain_snippet("…buy \u{1}fresh\u{2}\nmangoes…"), "…buy fresh mangoes…");
    }
}
