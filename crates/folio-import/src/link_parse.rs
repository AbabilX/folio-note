pub struct WikiLink<'a> {
    pub embed: bool,
    pub target: &'a str,
    pub alias: Option<&'a str>,
    pub length: usize,
}

impl WikiLink<'_> {
    pub fn width(&self) -> Option<u32> {
        let alias = self.alias?.trim();
        let first = alias.split('x').next()?;
        first.parse().ok().filter(|width| *width > 0)
    }

    pub fn label(&self) -> &str {
        match self.alias {
            Some(alias) if !alias.trim().is_empty() && self.width().is_none() => alias.trim(),
            _ => self.target,
        }
    }
}

pub fn parse_wiki_link(rest: &str) -> Option<WikiLink<'_>> {
    let embed = rest.starts_with("![[");
    let start = if embed { 3 } else if rest.starts_with("[[") { 2 } else { return None };
    let end = start + rest[start..].find("]]")?;
    let inner = &rest[start..end];
    if inner.trim().is_empty() || inner.contains('[') {
        return None;
    }
    let (target, alias) = match inner.split_once('|') {
        Some((target, alias)) => (target, Some(alias)),
        None => (inner, None),
    };
    let target = target.split('#').next().unwrap_or("").trim();
    Some(WikiLink { embed, target, alias, length: end + 2 })
}

pub struct MarkdownLink<'a> {
    pub embed: bool,
    pub label: &'a str,
    pub destination: &'a str,
    pub title: &'a str,
    pub length: usize,
}

impl MarkdownLink<'_> {
    pub fn is_local(&self) -> bool {
        let destination = self.destination.trim();
        !destination.is_empty() && !destination.starts_with('#') && !destination.contains(':')
    }

    pub fn path(&self) -> &str {
        self.destination.split('#').next().unwrap_or("").trim()
    }
}

fn closing_bracket(text: &str) -> Option<usize> {
    let mut depth = 0;
    let mut escaped = false;
    for (index, c) in text.char_indices() {
        match (c, escaped) {
            (_, true) => escaped = false,
            ('\\', false) => escaped = true,
            ('[', false) => depth += 1,
            (']', false) if depth == 0 => return Some(index),
            (']', false) => depth -= 1,
            _ => {}
        }
    }
    None
}

fn destination_end(text: &str) -> Option<usize> {
    if let Some(inside) = text.strip_prefix('<') {
        return inside.find('>').map(|end| end + 2);
    }
    let mut depth = 0;
    for (index, c) in text.char_indices() {
        match c {
            '(' => depth += 1,
            ')' if depth == 0 => return Some(index),
            ')' => depth -= 1,
            c if c.is_whitespace() => return Some(index),
            _ => {}
        }
    }
    None
}

pub fn parse_markdown_link(rest: &str) -> Option<MarkdownLink<'_>> {
    let embed = rest.starts_with("![");
    let label_start = if embed { 2 } else if rest.starts_with('[') { 1 } else { return None };
    let label_end = label_start + closing_bracket(&rest[label_start..])?;
    let after_label = &rest[label_end + 1..];
    let inside = after_label.strip_prefix('(')?;
    let destination_length = destination_end(inside)?;
    let raw_destination = &inside[..destination_length];
    let close = destination_length + inside[destination_length..].find(')')?;
    let destination = raw_destination.strip_prefix('<').and_then(|d| d.strip_suffix('>')).unwrap_or(raw_destination);
    Some(MarkdownLink {
        embed,
        label: &rest[label_start..label_end],
        destination,
        title: &inside[destination_length..close],
        length: label_end + 2 + close + 1,
    })
}
