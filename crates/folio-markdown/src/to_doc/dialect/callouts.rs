use super::lines::{is_blank, protected, quote_depth, split_prefix};

const MAX_FOLDED_DEPTH: usize = 8;

const KINDS: [(&str, &[&str]); 8] = [
    ("💡", &["tip", "hint"]),
    ("ℹ️", &["note", "info"]),
    ("✅", &["success", "check", "done"]),
    ("⚠️", &["warning", "caution", "attention"]),
    ("❗", &["important"]),
    ("📌", &["todo", "example"]),
    ("❓", &["question", "faq", "help"]),
    ("🔥", &["danger", "error", "bug", "failure", "fail", "missing"]),
];

struct Marker<'a> {
    icon: &'static str,
    name: &'a str,
    foldable: bool,
    title: &'a str,
}

pub fn rewrite(markdown: &str) -> String {
    if !markdown.contains("[!") {
        return markdown.to_string();
    }
    let source: Vec<&str> = markdown.split('\n').collect();
    let mut out = Vec::new();
    rewrite_lines(&source, &protected(markdown), 0, &mut out);
    out.join("\n")
}

fn read_marker(body: &str) -> Option<Marker<'_>> {
    let (name, rest) = body.strip_prefix("[!")?.split_once(']')?;
    let icon = KINDS.iter().find(|(_, names)| names.iter().any(|known| name.eq_ignore_ascii_case(known)))?.0;
    let after_fold = rest.strip_prefix(['-', '+']);
    let title = after_fold.unwrap_or(rest);
    if !title.is_empty() && !title.starts_with([' ', '\t', '\r']) {
        return None;
    }
    Some(Marker { icon, name, foldable: after_fold.is_some(), title: title.trim() })
}

fn starts_quote(source: &[&str], index: usize) -> bool {
    let depth = quote_depth(source[index]);
    depth > 0 && (index == 0 || quote_depth(source[index - 1]) < depth)
}

fn rewrite_lines(source: &[&str], protected: &[bool], level: usize, out: &mut Vec<String>) {
    let mut index = 0;
    while index < source.len() {
        let (prefix, body) = split_prefix(source[index]);
        let marker = (!protected[index] && starts_quote(source, index)).then(|| read_marker(body)).flatten();
        index += match marker {
            Some(marker) if !marker.foldable => write_callout(&marker, prefix, &source[index + 1..], out),
            Some(marker) if level < MAX_FOLDED_DEPTH => write_toggle(&marker, prefix, &source[index + 1..], &protected[index + 1..], level, out),
            _ => {
                out.push(source[index].to_string());
                1
            }
        };
    }
}

fn write_callout(marker: &Marker, prefix: &str, following: &[&str], out: &mut Vec<String>) -> usize {
    let prefix = format!("{} ", prefix.trim_end());
    let title = marker.title.trim_end_matches('\\');
    out.push(match title {
        "" => format!("{prefix}{}", marker.icon),
        _ if title.starts_with("**") || title.ends_with("**") => format!("{prefix}{} {title}", marker.icon),
        _ => format!("{prefix}{} **{title}**", marker.icon),
    });
    let depth = quote_depth(&prefix);
    let blank_lines = following.iter().take_while(|line| quote_depth(line) == depth && is_blank(line)).count();
    if following.get(blank_lines).is_some_and(|line| split_prefix(line).1.starts_with('|')) {
        out.push(prefix.trim_end().to_string());
    }
    1 + blank_lines
}

fn write_toggle(marker: &Marker, prefix: &str, following: &[&str], protected: &[bool], level: usize, out: &mut Vec<String>) -> usize {
    let depth = quote_depth(prefix);
    let count = following.iter().take_while(|line| quote_depth(line) >= depth).count();
    let body: Vec<String> = following[..count].iter().map(|line| without_quote_level(line, depth)).collect();
    let body: Vec<&str> = body.iter().map(String::as_str).collect();
    let outer = &prefix[..prefix.rfind('>').unwrap_or(0)];
    let blank = outer.trim_end().to_string();
    out.push(format!("{outer}<details><summary>{}</summary>", summary_of(marker)));
    out.push(blank.clone());
    rewrite_lines(&body, &protected[..count], level + 1, out);
    out.extend([blank.clone(), format!("{outer}</details>"), blank]);
    1 + count
}

fn without_quote_level(line: &str, depth: usize) -> String {
    let Some((position, _)) = line.match_indices('>').nth(depth - 1) else { return line.to_string() };
    let rest = &line[position + 1..];
    format!("{}{}", &line[..position], rest.strip_prefix(' ').unwrap_or(rest))
}

fn summary_of(marker: &Marker) -> String {
    let title = if marker.title.is_empty() { capitalized(marker.name) } else { marker.title.to_string() };
    title.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;")
}

fn capitalized(name: &str) -> String {
    let lower = name.to_ascii_lowercase();
    let mut characters = lower.chars();
    characters.next().map(|first| first.to_ascii_uppercase().to_string() + characters.as_str()).unwrap_or_default()
}
