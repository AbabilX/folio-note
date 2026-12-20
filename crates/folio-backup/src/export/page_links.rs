use super::names::link_path;
use std::collections::HashMap;

const MARKER: &str = "](folio://page/";

pub fn relative_path(from_folder: &str, to_path: &str) -> String {
    let from: Vec<&str> = from_folder.split('/').collect();
    let to: Vec<&str> = to_path.split('/').collect();
    let to_folders = &to[..to.len() - 1];
    let shared = from.iter().zip(to_folders).take_while(|(left, right)| left == right).count();
    let mut parts = vec![".."; from.len() - shared];
    parts.extend(&to[shared..]);
    link_path(&parts.join("/"))
}

fn is_escaped(text: &[u8], index: usize) -> bool {
    text[..index].iter().rev().take_while(|byte| **byte == b'\\').count() % 2 == 1
}

fn label_start(text: &str) -> Option<usize> {
    let bytes = text.as_bytes();
    let mut depth = 1;
    for index in (0..bytes.len()).rev() {
        if is_escaped(bytes, index) {
            continue;
        }
        match bytes[index] {
            b']' => depth += 1,
            b'[' => depth -= 1,
            _ => {}
        }
        if depth == 0 {
            return Some(index);
        }
    }
    None
}

fn read_page_id(after_marker: &str) -> Option<(i64, usize)> {
    let digits = after_marker.bytes().take_while(u8::is_ascii_digit).count();
    if digits == 0 || after_marker.as_bytes().get(digits) != Some(&b')') {
        return None;
    }
    Some((after_marker[..digits].parse().ok()?, digits + 1))
}

fn keep_only_the_label(out: &mut String) -> bool {
    let Some(start) = label_start(out) else {
        return false;
    };
    let label = out.split_off(start + 1);
    out.pop();
    out.push_str(&label);
    true
}

pub fn rewrite_page_links(markdown: &str, from_folder: &str, page_paths: &HashMap<i64, String>) -> String {
    let mut out = String::with_capacity(markdown.len());
    let mut rest = markdown;
    while let Some(at) = rest.find(MARKER) {
        out.push_str(&rest[..at]);
        let after = &rest[at + MARKER.len()..];
        match read_page_id(after) {
            Some((id, used)) => {
                match page_paths.get(&id) {
                    Some(path) => out.push_str(&format!("]({})", relative_path(from_folder, path))),
                    None if keep_only_the_label(&mut out) => {}
                    None => out.push_str(&rest[at..at + MARKER.len() + used]),
                }
                rest = &after[used..];
            }
            None => {
                out.push_str(MARKER);
                rest = after;
            }
        }
    }
    out.push_str(rest);
    out
}

#[cfg(test)]
mod tests {
    use super::{relative_path, rewrite_page_links};
    use std::collections::HashMap;

    fn paths() -> HashMap<i64, String> {
        HashMap::from([(7, "Home/Work/Plan.md".to_string()), (8, "Home/My Notes.md".to_string())])
    }

    #[test]
    fn paths_go_down_up_and_across() {
        assert_eq!(relative_path("Home", "Home/Work/Plan.md"), "Work/Plan.md");
        assert_eq!(relative_path("Home/Work", "Home/Top.md"), "../Top.md");
        assert_eq!(relative_path("Home/Work", "Side/Far.md"), "../../Side/Far.md");
        assert_eq!(relative_path("Home", "Home/My Notes.md"), "My%20Notes.md");
    }

    #[test]
    fn known_pages_get_a_relative_path_and_keep_their_label() {
        let out = rewrite_page_links("see [the **plan**](folio://page/7) now", "Home", &paths());
        assert_eq!(out, "see [the **plan**](Work/Plan.md) now");
    }

    #[test]
    fn unknown_pages_keep_only_the_label() {
        let out = rewrite_page_links("a [old \\[x\\] page](folio://page/99) b [ok](https://x.dev)", "Home", &paths());
        assert_eq!(out, "a old \\[x\\] page b [ok](https://x.dev)");
    }

    #[test]
    fn several_links_and_odd_text_are_handled() {
        let text = "[a](folio://page/7) [b](folio://page/8) [c](folio://page/x) ](folio://page/7";
        let out = rewrite_page_links(text, "Home/Work", &paths());
        assert_eq!(out, "[a](Plan.md) [b](../My%20Notes.md) [c](folio://page/x) ](folio://page/7");
    }

    #[test]
    fn text_without_links_is_unchanged() {
        assert_eq!(rewrite_page_links("plain ☺", "Home", &paths()), "plain ☺");
    }
}
