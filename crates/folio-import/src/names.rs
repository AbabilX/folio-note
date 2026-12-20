const NOTION_ID_LENGTH: usize = 32;

fn strip_markdown_extension(name: &str) -> &str {
    let lower = name.to_ascii_lowercase();
    for extension in [".markdown", ".md"] {
        if lower.ends_with(extension) {
            return &name[..name.len() - extension.len()];
        }
    }
    name
}

pub fn is_markdown(path: &str) -> bool {
    strip_markdown_extension(path).len() != path.len()
}

fn without_notion_id(stem: &str) -> &str {
    let stem = stem.trim();
    if let Some((title, id)) = stem.rsplit_once(' ') {
        let id = id.strip_suffix("_all").unwrap_or(id);
        let is_notion_id = id.len() == NOTION_ID_LENGTH && id.chars().all(|c| c.is_ascii_hexdigit());
        if is_notion_id && !title.trim().is_empty() {
            return title.trim();
        }
    }
    stem
}

pub fn clean_name(name: &str) -> String {
    without_notion_id(strip_markdown_extension(name)).to_string()
}

pub fn clean_file_name(name: &str) -> String {
    match name.rsplit_once('.') {
        Some((stem, extension)) if !stem.is_empty() => format!("{}.{extension}", without_notion_id(stem)),
        _ => without_notion_id(name).to_string(),
    }
}

fn leading_heading(line: &str) -> Option<&str> {
    let title = line.trim().strip_prefix("# ")?.trim().trim_end_matches('#').trim();
    (!title.is_empty()).then_some(title)
}

pub fn page_title(markdown: &str, fallback: &str) -> (String, String) {
    let skipped = markdown.len() - markdown.trim_start_matches(['\n', '\r', ' ', '\t']).len();
    let rest = &markdown[skipped..];
    let (first_line, after) = rest.split_once('\n').unwrap_or((rest, ""));
    match leading_heading(first_line) {
        Some(title) => (title.to_string(), after.to_string()),
        None => (fallback.to_string(), markdown.to_string()),
    }
}
