use std::collections::HashSet;

const MAX_NAME_CHARS: usize = 100;

fn is_unsafe_char(character: char) -> bool {
    character.is_control() || matches!(character, '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|')
}

pub fn safe_name(title: &str) -> String {
    let replaced: String = title.chars().map(|character| if is_unsafe_char(character) { '-' } else { character }).collect();
    let trimmed = replaced.trim_matches(|character: char| character.is_whitespace() || character == '.');
    let short: String = trimmed.chars().take(MAX_NAME_CHARS).collect();
    if short.is_empty() { "Untitled".to_string() } else { short }
}

pub fn with_extension_of(title: &str, stored_name: &str) -> String {
    let name = safe_name(title);
    let Some((_, extension)) = stored_name.rsplit_once('.') else {
        return name;
    };
    let suffix = format!(".{}", extension.to_lowercase());
    if name.to_lowercase().ends_with(&suffix) { name } else { format!("{name}{suffix}") }
}

pub fn link_path(path: &str) -> String {
    let mut encoded = String::new();
    for byte in path.bytes() {
        if byte.is_ascii_alphanumeric() || matches!(byte, b'-' | b'_' | b'.' | b'~' | b'/') {
            encoded.push(byte as char);
        } else {
            encoded.push_str(&format!("%{byte:02X}"));
        }
    }
    encoded
}

#[derive(Default)]
pub struct UsedNames(HashSet<String>);

impl UsedNames {
    pub fn unique(&mut self, stem: &str, extension: &str) -> String {
        let mut candidate = format!("{stem}{extension}");
        let mut number = 2;
        while self.0.contains(&candidate.to_lowercase()) {
            candidate = format!("{stem} ({number}){extension}");
            number += 1;
        }
        self.0.insert(candidate.to_lowercase());
        candidate
    }
}

#[cfg(test)]
mod tests {
    use super::{UsedNames, link_path, safe_name, with_extension_of};

    #[test]
    fn keeps_plain_and_bangla_titles() {
        assert_eq!(safe_name("Plan"), "Plan");
        assert_eq!(safe_name("আমার নোট"), "আমার নোট");
    }

    #[test]
    fn removes_path_parts_dots_and_empty_titles() {
        assert_eq!(safe_name("../../etc/passwd"), "-..-etc-passwd");
        assert_eq!(safe_name(" . "), "Untitled");
        assert_eq!(safe_name(&"x".repeat(300)).chars().count(), 100);
    }

    #[test]
    fn names_never_hold_a_separator() {
        for title in ["a/b", "a\\b", "..", "../x", "C:\\x", "a\u{0}b", ""] {
            let name = safe_name(title);
            assert!(!name.contains('/') && !name.contains('\\') && name != ".." && name != ".", "{title} -> {name}");
        }
    }

    #[test]
    fn same_names_get_a_number_ignoring_case() {
        let mut used = UsedNames::default();
        assert_eq!(used.unique("Plan", ".md"), "Plan.md");
        assert_eq!(used.unique("plan", ".md"), "plan (2).md");
        assert_eq!(used.unique("Plan", ".md"), "Plan (3).md");
    }

    #[test]
    fn a_file_title_keeps_its_stored_extension() {
        assert_eq!(with_extension_of("Report", "old.pdf"), "Report.pdf");
        assert_eq!(with_extension_of("Report.PDF", "old.pdf"), "Report.PDF");
        assert_eq!(with_extension_of("Report", "noext"), "Report");
    }

    #[test]
    fn link_paths_are_percent_encoded() {
        assert_eq!(link_path("attachments/my file (1).png"), "attachments/my%20file%20%281%29.png");
        assert_eq!(link_path("নোট.png"), "%E0%A6%A8%E0%A7%8B%E0%A6%9F.png");
    }
}
