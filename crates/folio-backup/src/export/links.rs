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

const IMAGE_EXTENSIONS: [&str; 6] = ["png", "jpg", "jpeg", "gif", "webp", "svg"];
const FILE_LABEL_START: &str = "[📎 ";

fn is_image_path(path: &str) -> bool {
    let extension = path.rsplit('.').next().unwrap_or("").to_lowercase();
    IMAGE_EXTENSIONS.contains(&extension.as_str())
}

fn read_title(rest: &str) -> Option<(String, &str)> {
    let mut chars = rest.strip_prefix(" \"")?.char_indices();
    let mut title = String::new();
    while let Some((index, character)) = chars.next() {
        match character {
            '"' => return Some((title, &rest[index + 3..])),
            '\\' => match chars.next() {
                Some((_, escaped @ ('"' | '\\'))) => title.push(escaped),
                Some((_, other)) => title.extend(['\\', other]),
                None => return None,
            },
            other => title.push(other),
        }
    }
    None
}

fn alt_text(text: &str) -> String {
    text.chars().filter(|character| !matches!(character, '[' | ']')).map(|character| if character == '\n' { ' ' } else { character }).collect()
}

fn turn_label_into_image(out: &mut String, after_href: &str) -> Option<usize> {
    let start = out.rfind(FILE_LABEL_START)?;
    let name = out[start + FILE_LABEL_START.len()..].to_string();
    if name.contains([']', '\n']) {
        return None;
    }
    let (alt, rest) = match read_title(after_href) {
        Some((caption, rest)) if !caption.trim().is_empty() => (alt_text(&caption), rest),
        Some((_, rest)) => (name, rest),
        None => (name, after_href),
    };
    out.truncate(start);
    out.push_str(&format!("![{alt}"));
    Some(after_href.len() - rest.len())
}

pub fn rewrite_attachment_links(markdown: &str, paths: &HashMap<String, String>) -> String {
    let mut pieces = markdown.split(MARKER);
    let mut out = pieces.next().unwrap_or("").to_string();
    for piece in pieces {
        let end = href_end(piece);
        let Some(path) = paths.get(id_of(&piece[..end])) else {
            out.push_str(MARKER);
            out.push_str(piece);
            continue;
        };
        let after_href = &piece[end..];
        let skipped = if is_image_path(path) { turn_label_into_image(&mut out, after_href) } else { None };
        out.push_str("](");
        out.push_str(path);
        match skipped {
            Some(used) => out.push_str(&after_href[used..]),
            None => out.push_str(after_href),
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
    fn a_file_becomes_a_relative_link_and_keeps_its_caption() {
        let text = "[📎 a.pdf](attachment:doc1 \"সূর্যাস্ত\") end";
        let out = rewrite_attachment_links(text, &one("doc1", "attachments/a.pdf"));
        assert_eq!(out, "[📎 a.pdf](attachments/a.pdf \"সূর্যাস্ত\") end");
    }

    #[test]
    fn an_image_becomes_a_markdown_image_named_by_its_file() {
        let text = "before [📎 p.png](attachment:img456#w=420&a=center) after";
        let out = rewrite_attachment_links(text, &one("img456", "attachments/p.png"));
        assert_eq!(out, "before ![p.png](attachments/p.png) after");
    }

    #[test]
    fn an_image_uses_its_caption_as_the_alt_text() {
        let text = "[📎 p.png](attachment:img456#w=420 \"সূর্যাস্ত \\\"দেখুন\\\"\")";
        let out = rewrite_attachment_links(text, &one("img456", "attachments/p.png"));
        assert_eq!(out, "![সূর্যাস্ত \"দেখুন\"](attachments/p.png)");
    }

    #[test]
    fn every_picture_extension_becomes_an_image() {
        for extension in ["png", "jpg", "JPEG", "gif", "webp", "svg"] {
            let path = format!("attachments/x.{extension}");
            let out = rewrite_attachment_links("[📎 x](attachment:a)", &one("a", &path));
            assert_eq!(out, format!("![x]({path})"));
        }
        let out = rewrite_attachment_links("[📎 x.txt](attachment:a)", &one("a", "attachments/x.txt"));
        assert_eq!(out, "[📎 x.txt](attachments/x.txt)");
    }

    #[test]
    fn sound_and_film_stay_ordinary_file_links() {
        for path in ["attachments/a.mp3", "attachments/a.mp4", "attachments/a.webm"] {
            let out = rewrite_attachment_links("[📎 a](attachment:a)", &one("a", path));
            assert_eq!(out, format!("[📎 a]({path})"));
        }
    }

    #[test]
    fn an_image_inside_a_table_cell_keeps_its_cell() {
        let text = "| [📎 p.png](attachment:i#w=80) | b |";
        let out = rewrite_attachment_links(text, &one("i", "attachments/p.png"));
        assert_eq!(out, "| ![p.png](attachments/p.png) | b |");
    }

    #[test]
    fn a_plain_link_to_an_image_is_not_turned_into_a_picture() {
        let out = rewrite_attachment_links("[see it](attachment:i)", &one("i", "attachments/p.png"));
        assert_eq!(out, "[see it](attachments/p.png)");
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
