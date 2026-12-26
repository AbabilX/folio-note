use super::lines::{is_blank, protected, split_prefix};

const OPENINGS: [&str; 2] = ["<details>", "<details open>"];
const CLOSING: &str = "</details>";
const PLAIN_STYLE_TAGS: [&str; 13] = ["b", "strong", "i", "em", "u", "code", "kbd", "h1", "h2", "h3", "h4", "h5", "h6"];

#[derive(Default)]
struct Toggles {
    lines: Vec<String>,
    open: usize,
}

pub fn rewrite(markdown: &str) -> String {
    let source: Vec<&str> = markdown.split('\n').collect();
    let protected = protected(markdown);
    let mut toggles = Toggles::default();
    let mut index = 0;
    while index < source.len() {
        let line = source[index];
        let used = if protected[index] { None } else { toggles.open_at(&source[index..]) };
        match used {
            Some(count) => index += count,
            None => {
                if protected[index] || !toggles.close(split_prefix(line)) {
                    toggles.lines.push(line.to_string());
                }
                index += 1;
            }
        }
    }
    toggles.lines.join("\n")
}

fn strip_start<'a>(text: &'a str, tag: &str) -> Option<&'a str> {
    text.get(..tag.len()).filter(|start| start.eq_ignore_ascii_case(tag)).map(|_| &text[tag.len()..])
}

fn split_summary(text: &str) -> Option<(String, &str)> {
    let mut rest = strip_start(text, "<summary>")?;
    let mut summary = String::new();
    loop {
        let start = rest.find('<')?;
        summary.push_str(&rest[..start]);
        rest = &rest[start..];
        if let Some(tail) = strip_start(rest, "</summary>") {
            return Some((summary, tail.trim()));
        }
        rest = after_style_tag(rest)?;
    }
}

fn after_style_tag(text: &str) -> Option<&str> {
    let (tag, rest) = text.strip_prefix('<')?.split_once('>')?;
    let name = tag.strip_prefix('/').unwrap_or(tag);
    PLAIN_STYLE_TAGS.iter().any(|known| name.eq_ignore_ascii_case(known)).then_some(rest)
}

impl Toggles {
    fn open_at(&mut self, rest: &[&str]) -> Option<usize> {
        let (prefix, body) = split_prefix(rest[0]);
        let after_tag = OPENINGS.iter().find_map(|tag| strip_start(body, tag))?.trim();
        let (summary_text, used) = if after_tag.is_empty() {
            let next = 1 + rest[1..].iter().position(|line| !is_blank(line))?;
            (split_prefix(rest[next]).1.trim(), next + 1)
        } else {
            (after_tag, 1)
        };
        let (summary, tail) = split_summary(summary_text)?;
        self.lines.push(format!("{prefix}<details><summary>{summary}</summary>"));
        self.lines.push(prefix.trim_end().to_string());
        self.open += 1;
        if !tail.is_empty() && !self.close((prefix, tail)) {
            self.lines.push(format!("{prefix}{tail}"));
        }
        Some(used)
    }

    fn close(&mut self, (prefix, body): (&str, &str)) -> bool {
        if self.open == 0 {
            return false;
        }
        let body = body.trim_end();
        let Some(start) = body.len().checked_sub(CLOSING.len()) else { return false };
        if !body.get(start..).is_some_and(|end| end.eq_ignore_ascii_case(CLOSING)) {
            return false;
        }
        if start > 0 {
            self.lines.push(format!("{prefix}{}", &body[..start]));
        }
        let blank = prefix.trim_end().to_string();
        self.lines.extend([blank.clone(), format!("{prefix}{CLOSING}"), blank]);
        self.open -= 1;
        true
    }
}
