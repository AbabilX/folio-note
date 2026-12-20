use crate::link_parse::{MarkdownLink, WikiLink, parse_markdown_link, parse_wiki_link};

pub enum LinkTarget<'a> {
    Wiki(&'a str),
    Path(&'a str),
}

#[derive(Debug, Default)]
pub struct Rewritten {
    pub text: String,
    pub resolved: usize,
    pub unresolved: usize,
}

type Resolve<'r> = &'r mut dyn FnMut(LinkTarget) -> Option<String>;

fn fence_marker(line: &str) -> Option<String> {
    let trimmed = line.trim_start();
    let mark = trimmed.chars().next().filter(|c| *c == '`' || *c == '~')?;
    let run: String = trimmed.chars().take_while(|c| *c == mark).collect();
    (run.len() >= 3).then_some(run)
}

pub fn rewrite_links(markdown: &str, resolve: Resolve) -> Rewritten {
    let mut out = Rewritten { text: String::with_capacity(markdown.len()), ..Rewritten::default() };
    let mut open_fence: Option<String> = None;
    for line in markdown.split_inclusive('\n') {
        match &open_fence {
            Some(fence) => {
                if line.trim_start().starts_with(fence.as_str()) {
                    open_fence = None;
                }
                out.text.push_str(line);
            }
            None if fence_marker(line).is_some() => {
                open_fence = fence_marker(line);
                out.text.push_str(line);
            }
            None => rewrite_line(line, resolve, &mut out),
        }
    }
    out
}

fn code_span_length(rest: &str) -> usize {
    let run = rest.len() - rest.trim_start_matches('`').len();
    let fence = &rest[..run];
    match rest[run..].find(fence) {
        Some(end) => run + end + run,
        None => run,
    }
}

fn rewrite_line(line: &str, resolve: Resolve, out: &mut Rewritten) {
    let mut index = 0;
    while index < line.len() {
        let rest = &line[index..];
        let first = rest.chars().next().unwrap_or(' ');
        let consumed = match first {
            '\\' => Some(1 + rest[1..].chars().next().map(char::len_utf8).unwrap_or(0)),
            '`' => Some(code_span_length(rest)),
            '!' | '[' => None,
            _ => Some(first.len_utf8()),
        };
        let length = match consumed {
            Some(length) => {
                out.text.push_str(&rest[..length]);
                length
            }
            None => rewrite_link(rest, resolve, out),
        };
        index += length;
    }
}

fn rewrite_link(rest: &str, resolve: Resolve, out: &mut Rewritten) -> usize {
    if let Some(wiki) = parse_wiki_link(rest) {
        write_wiki(&rest[..wiki.length], &wiki, resolve, out);
        return wiki.length;
    }
    if let Some(link) = parse_markdown_link(rest) {
        write_markdown(&rest[..link.length], &link, resolve, out);
        return link.length;
    }
    out.text.push(rest.chars().next().unwrap_or(' '));
    1
}

fn escape_label(label: &str) -> String {
    label.replace('[', "\\[").replace(']', "\\]")
}

fn count(out: &mut Rewritten, href: &Option<String>) {
    match href {
        Some(_) => out.resolved += 1,
        None => out.unresolved += 1,
    }
}

fn write_wiki(raw: &str, wiki: &WikiLink, resolve: Resolve, out: &mut Rewritten) {
    if wiki.target.is_empty() {
        out.text.push_str(raw);
        return;
    }
    let href = resolve(LinkTarget::Wiki(wiki.target));
    count(out, &href);
    let Some(href) = href else {
        out.text.push_str(raw);
        return;
    };
    let is_file = href.starts_with("attachment:");
    let label = escape_label(wiki.label());
    match (wiki.embed && is_file, wiki.width()) {
        (true, Some(width)) => out.text.push_str(&format!("![{label}]({href}#w={width})")),
        (true, None) => out.text.push_str(&format!("![{label}]({href})")),
        _ => out.text.push_str(&format!("[{label}]({href})")),
    }
}

fn write_markdown(raw: &str, link: &MarkdownLink, resolve: Resolve, out: &mut Rewritten) {
    if !link.is_local() {
        out.text.push_str(raw);
        return;
    }
    let href = resolve(LinkTarget::Path(link.path()));
    count(out, &href);
    match href {
        Some(href) => {
            let bang = if link.embed { "!" } else { "" };
            out.text.push_str(&format!("{bang}[{}]({href}{})", link.label, link.title));
        }
        None => out.text.push_str(raw),
    }
}
