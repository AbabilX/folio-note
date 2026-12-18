pub fn text_lines(text: &str) -> Vec<&str> {
    if text.is_empty() {
        return Vec::new();
    }
    let body = text.strip_suffix('\n').unwrap_or(text);
    body.split('\n').collect()
}

pub fn owned_lines(text: &str) -> Vec<String> {
    text_lines(text).into_iter().map(String::from).collect()
}

pub fn numbered(lines: &[&str], first_number: usize) -> String {
    let mut out = String::new();
    for (offset, line) in lines.iter().enumerate() {
        out.push_str(&format!("{:>6}\t{line}\n", first_number + offset));
    }
    out
}

pub fn range_label(start: usize, end: usize, total: usize) -> String {
    if total == 0 {
        return "0 lines".to_string();
    }
    format!("lines {start}-{end} of {total}")
}

#[cfg(test)]
mod tests {
    use super::{numbered, text_lines};

    #[test]
    fn splits_lines_like_an_editor() {
        assert!(text_lines("").is_empty());
        assert_eq!(text_lines("a\nb\n"), vec!["a", "b"]);
        assert_eq!(text_lines("a\n\n"), vec!["a", ""]);
        assert_eq!(text_lines("\n"), vec![""]);
    }

    #[test]
    fn numbers_lines_like_cat() {
        assert_eq!(numbered(&["x", ""], 9), "     9\tx\n    10\t\n");
    }
}
