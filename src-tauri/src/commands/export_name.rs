const MAX_NAME_CHARS: usize = 120;

pub struct ExportKind {
    pub extension: &'static str,
    pub label: &'static str,
}

const KINDS: [ExportKind; 2] = [
    ExportKind { extension: "md", label: "Markdown" },
    ExportKind { extension: "docx", label: "Word document" },
];

fn is_unsafe_char(character: char) -> bool {
    character.is_control() || matches!(character, '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|')
}

pub fn safe_file_name(name: &str) -> String {
    let replaced: String = name
        .chars()
        .map(|character| if is_unsafe_char(character) { '-' } else { character })
        .collect();
    let trimmed = replaced.trim_matches(|character: char| character.is_whitespace() || character == '.' || character == '-');
    let short: String = trimmed.chars().take(MAX_NAME_CHARS).collect();
    if short.is_empty() { "Untitled".to_string() } else { short }
}

pub fn export_kind(file_name: &str) -> Option<&'static ExportKind> {
    let extension = file_name.rsplit_once('.')?.1.to_lowercase();
    KINDS.iter().find(|kind| kind.extension == extension)
}

#[cfg(test)]
mod tests {
    use super::{export_kind, safe_file_name};

    #[test]
    fn keeps_plain_and_bangla_names() {
        assert_eq!(safe_file_name("Plan.md"), "Plan.md");
        assert_eq!(safe_file_name("আমার নোট.docx"), "আমার নোট.docx");
    }

    #[test]
    fn removes_path_parts_and_control_characters() {
        assert_eq!(safe_file_name("../../etc/passwd.md"), "etc-passwd.md");
        assert_eq!(safe_file_name("a\\b\u{0}c.md"), "a-b-c.md");
        assert_eq!(safe_file_name(" / "), "Untitled");
    }

    #[test]
    fn caps_the_length() {
        assert_eq!(safe_file_name(&"x".repeat(300)).chars().count(), 120);
    }

    #[test]
    fn only_markdown_and_word_are_allowed() {
        assert_eq!(export_kind("a.md").map(|kind| kind.label), Some("Markdown"));
        assert_eq!(export_kind("a.DOCX").map(|kind| kind.extension), Some("docx"));
        assert!(export_kind("a.sh").is_none());
        assert!(export_kind("noextension").is_none());
    }
}
