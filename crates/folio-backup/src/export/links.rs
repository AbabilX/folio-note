use std::collections::HashMap;

const MARKER: &str = "](attachment:";

fn href_end(text: &str) -> usize {
    text.find([' ', ')', '\n']).unwrap_or(text.len())
}

fn id_of(href_after_scheme: &str) -> &str {
    href_after_scheme.split('#').next().unwrap_or("")
}

pub fn attachment_ids(markdown: &str) -> Vec<String> {
    let mut ids = Vec::new();
    for piece in markdown.split(MARKER).skip(1) {
        let id = id_of(&piece[..href_end(piece)]);
        if !id.is_empty() && !ids.iter().any(|known| known == id) {
            ids.push(id.to_string());
        }
    }
    ids
}

pub fn rewrite_attachment_links(markdown: &str, paths: &HashMap<String, String>) -> String {
    let mut pieces = markdown.split(MARKER);
    let mut out = pieces.next().unwrap_or("").to_string();
    for piece in pieces {
        let end = href_end(piece);
        match paths.get(id_of(&piece[..end])) {
            Some(path) => {
                out.push_str("](");
                out.push_str(path);
                out.push_str(&piece[end..]);
            }
            None => {
                out.push_str(MARKER);
                out.push_str(piece);
            }
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::{attachment_ids, rewrite_attachment_links};
    use std::collections::HashMap;

    fn one(id: &str, path: &str) -> HashMap<String, String> {
        HashMap::from([(id.to_string(), path.to_string())])
    }

    #[test]
    fn finds_each_attachment_once() {
        let text = "[📎 a.pdf](attachment:abc123)\n\n[📎 p.png](attachment:img456#w=420&a=center \"x\") [📎 a.pdf](attachment:abc123)";
        assert_eq!(attachment_ids(text), vec!["abc123", "img456"]);
    }

    #[test]
    fn rewrites_to_a_relative_path_and_keeps_the_caption() {
        let text = "[📎 p.png](attachment:img456#w=420&a=center \"সূর্যাস্ত\") end";
        let out = rewrite_attachment_links(text, &one("img456", "attachments/p.png"));
        assert_eq!(out, "[📎 p.png](attachments/p.png \"সূর্যাস্ত\") end");
    }

    #[test]
    fn leaves_unknown_and_ordinary_links_alone() {
        let text = "[x](attachment:nope) [y](https://example.com) [z](folio://page/4)";
        assert_eq!(rewrite_attachment_links(text, &one("abc", "a/b")), text);
    }

    #[test]
    fn text_without_links_is_unchanged() {
        assert_eq!(rewrite_attachment_links("plain", &HashMap::new()), "plain");
        assert!(attachment_ids("plain").is_empty());
    }
}
