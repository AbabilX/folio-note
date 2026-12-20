pub const PART_CHARS: usize = 40_000;

const TEXT_EXTENSIONS: [&str; 46] = [
    "txt", "md", "markdown", "csv", "tsv", "json", "jsonl", "yaml", "yml", "toml", "xml", "html", "htm", "css", "svg", "log", "ini", "cfg",
    "conf", "sql", "sh", "js", "mjs", "ts", "tsx", "jsx", "py", "rb", "rs", "go", "java", "kt", "swift", "c", "h", "cpp", "hpp", "cs",
    "php", "lua", "r", "scala", "dart", "vue", "svelte", "tex",
];

pub fn extension(name: &str) -> String {
    name.rsplit_once('.').map(|(_, ext)| ext.to_ascii_lowercase()).unwrap_or_default()
}

pub fn is_text_like(ext: &str) -> bool {
    TEXT_EXTENSIONS.contains(&ext)
}

pub struct Part {
    pub body: String,
    pub first: usize,
    pub last: usize,
    pub total: usize,
}

impl Part {
    pub fn range_label(&self) -> String {
        format!("characters {}-{} of {}", self.first, self.last, self.total)
    }

    pub fn footer(&self) -> String {
        if self.last >= self.total {
            return String::new();
        }
        format!("\n\n[More follows. Call read_attachment again with the same arguments and offset={} to read the next part.]", self.last)
    }
}

pub fn window(text: &str, offset: usize) -> Result<Part, String> {
    let total = text.chars().count();
    if offset > total || (offset == total && total > 0) {
        return Err(format!("offset {offset} is past the end; the text has {total} characters"));
    }
    let start = text.char_indices().nth(offset).map_or(text.len(), |(index, _)| index);
    let body: String = text[start..].chars().take(PART_CHARS).collect();
    let last = offset + body.chars().count();
    Ok(Part { body, first: offset, last, total })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn short_text_is_one_part() {
        let part = window("héllo", 0).unwrap();
        assert_eq!((part.body.as_str(), part.first, part.last, part.total), ("héllo", 0, 5, 5));
        assert!(part.footer().is_empty());
    }

    #[test]
    fn long_text_names_the_next_offset() {
        let text = "é".repeat(PART_CHARS + 10);
        let part = window(&text, 0).unwrap();
        assert_eq!(part.last, PART_CHARS);
        assert!(part.footer().contains("offset=40000"));
        let rest = window(&text, PART_CHARS).unwrap();
        assert_eq!(rest.body.chars().count(), 10);
    }

    #[test]
    fn offset_past_the_end_is_refused() {
        assert!(window("abc", 4).is_err());
        assert!(window("abc", 3).is_err());
        assert!(window("", 0).is_ok());
    }

    #[test]
    fn knows_text_extensions() {
        assert!(is_text_like("rs") && is_text_like("csv"));
        assert!(!is_text_like("pdf") && !is_text_like(""));
        assert_eq!(extension("A.TXT"), "txt");
    }
}
