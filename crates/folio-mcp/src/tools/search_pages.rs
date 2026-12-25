use super::{Context, doc, outline, search};
use folio_store::{AgentHit, AgentQuery, AgentResults};

const MATCH_START: char = '\u{1}';
const MATCH_END: char = '\u{2}';
const PARTIAL_HEADER: &str = "Partial matches (not every word found):";

fn plain_snippet(snippet: &str) -> String {
    let without_marks: String = snippet.chars().filter(|c| *c != MATCH_START && *c != MATCH_END).collect();
    without_marks.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn place(context: &Context, id: i64) -> String {
    let mut path = context.store.node_place(id).map(|place| place.path).unwrap_or_default();
    path.pop();
    if path.is_empty() { String::new() } else { format!(" in {}", path.join(" › ")) }
}

fn preview(context: &Context, hit: &AgentHit, query: &str) -> Option<String> {
    let content = context.store.get_page(hit.node.id).ok()?.content;
    let text = doc::to_text(&content).ok()?;
    let shown = match search::find_ignoring_case(&text, query) {
        Some(start) => search::snippet(&text, start, 100),
        None if search::find_ignoring_case(&hit.node.title, query).is_some() => search::snippet(&text, 0, 80),
        None => return None,
    };
    Some(shown)
}

fn detail_lines(context: &Context, hit: &AgentHit, query: &str) -> Vec<String> {
    let mut lines = hit.fields.clone();
    let found = match &hit.snippet {
        Some(snippet) => Some(plain_snippet(snippet)),
        None if lines.is_empty() && !hit.partial => preview(context, hit, query),
        None => None,
    };
    lines.extend(found.filter(|line| !line.is_empty()));
    lines
}

fn describe(context: &Context, hit: &AgentHit, query: &str) -> String {
    let node = &hit.node;
    let mut text = format!("{} (space {}){}", outline::node_label(node), node.space_id, place(context, node.id));
    for line in detail_lines(context, hit, query) {
        text.push_str("\n    ");
        text.push_str(&line);
    }
    text
}

pub fn render(context: &Context, query: &AgentQuery, results: &AgentResults) -> String {
    let wanted = query.text;
    if results.hits.is_empty() && query.offset > 0 {
        return format!("No matches for \"{wanted}\" at offset {}.", query.offset);
    }
    if results.hits.is_empty() {
        return format!("No matches for \"{wanted}\".");
    }
    let mut lines = vec![format!("Results for \"{wanted}\":")];
    let mut marked = false;
    for hit in &results.hits {
        if hit.partial && !marked {
            lines.push(PARTIAL_HEADER.to_string());
            marked = true;
        }
        lines.push(describe(context, hit, wanted));
    }
    if let Some(offset) = results.next_offset {
        lines.push(format!("More results: call search again with offset {offset}."));
    }
    lines.join("\n")
}

#[cfg(test)]
mod tests {
    use super::plain_snippet;

    #[test]
    fn snippet_loses_its_match_marks_and_line_breaks() {
        assert_eq!(plain_snippet("…buy \u{1}fresh\u{2}\nmangoes…"), "…buy fresh mangoes…");
    }
}
