use super::escape::{link_destination, link_title};
use crate::mark::Mark;

pub fn opening(mark: &Mark, previous: Option<char>) -> String {
    let delimiter = match mark {
        Mark::Bold if previous == Some('*') => "__",
        Mark::Italic if previous == Some('*') => "_",
        Mark::Link { .. } => "[",
        Mark::Bold => "**",
        Mark::Italic => "*",
        Mark::Strike => "~~",
        Mark::Underline => "<u>",
        Mark::Highlight { color: Some(color) } => return format!("<mark data-color=\"{color}\">"),
        Mark::Highlight { color: None } => "==",
        Mark::TextColor { color } => return format!("<span data-color=\"{color}\">"),
        Mark::Code => "",
    };
    delimiter.to_string()
}

pub fn closing(mark: &Mark, opened_with: &str) -> String {
    if let Some(tag) = mark.html_tag() {
        return format!("</{tag}>");
    }
    match mark {
        Mark::Link { href, title } => {
            let title = title.as_deref().map(link_title).unwrap_or_default();
            format!("]({}{title})", link_destination(href))
        }
        _ => opened_with.into(),
    }
}
