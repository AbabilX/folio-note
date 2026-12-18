use super::escape::{link_destination, link_title};
use crate::mark::Mark;

pub fn opening(mark: &Mark, previous: Option<char>) -> &'static str {
    match mark {
        Mark::Bold if previous == Some('*') => "__",
        Mark::Italic if previous == Some('*') => "_",
        Mark::Link { .. } => "[",
        Mark::Bold => "**",
        Mark::Italic => "*",
        Mark::Strike => "~~",
        Mark::Underline => "<u>",
        Mark::Highlight => "==",
        Mark::Code => "",
    }
}

pub fn closing(mark: &Mark, opened_with: &str) -> String {
    match mark {
        Mark::Link { href, title } => {
            let title = title.as_deref().map(link_title).unwrap_or_default();
            format!("]({}{title})", link_destination(href))
        }
        Mark::Underline => "</u>".into(),
        _ => opened_with.into(),
    }
}
