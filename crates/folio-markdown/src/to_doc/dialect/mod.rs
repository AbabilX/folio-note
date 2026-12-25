mod callouts;
mod details;
mod lines;

use std::borrow::Cow;

const TRIGGERS: [&str; 3] = ["<details", "[!", "[^"];

pub fn normalize(markdown: &str) -> Cow<'_, str> {
    let lower = markdown.to_ascii_lowercase();
    if !TRIGGERS.iter().any(|trigger| lower.contains(trigger)) {
        return Cow::Borrowed(markdown);
    }
    let with_callouts = callouts::rewrite(markdown);
    let with_toggles = details::rewrite(&with_callouts);
    Cow::Owned(keep_footnotes_as_text(&with_toggles))
}

fn keep_footnotes_as_text(markdown: &str) -> String {
    let protected = lines::protected(markdown);
    let rewritten: Vec<String> = markdown
        .split('\n')
        .zip(protected)
        .map(|(line, protected)| {
            let (prefix, body) = lines::split_prefix(line);
            if protected || !is_footnote_definition(body) {
                return line.to_string();
            }
            format!("{prefix}\\{body}")
        })
        .collect();
    rewritten.join("\n")
}

fn is_footnote_definition(body: &str) -> bool {
    let Some(rest) = body.strip_prefix("[^") else { return false };
    rest.find(']').is_some_and(|end| rest[end + 1..].starts_with(':'))
}
