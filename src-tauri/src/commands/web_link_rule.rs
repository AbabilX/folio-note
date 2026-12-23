const MAX_LINK_LENGTH: usize = 4096;

pub fn checked_web_link(link: &str) -> Option<String> {
    let link = link.trim();
    if link.is_empty() || link.chars().count() > MAX_LINK_LENGTH {
        return None;
    }
    if link.chars().any(|c| c.is_whitespace() || c.is_control()) {
        return None;
    }
    let lower = link.to_ascii_lowercase();
    let rest = lower.strip_prefix("https://").or_else(|| lower.strip_prefix("http://"))?;
    let host_part = rest.split(['/', '?', '#']).next().unwrap_or("");
    let host = host_part.rsplit('@').next().unwrap_or("");
    if host.is_empty() || host.starts_with(':') {
        return None;
    }
    Some(link.to_string())
}

#[cfg(test)]
mod tests {
    use super::checked_web_link;

    #[test]
    fn accepts_http_and_https() {
        assert_eq!(checked_web_link("https://r4ds.hadley.nz/").as_deref(), Some("https://r4ds.hadley.nz/"));
        assert!(checked_web_link("HTTP://Example.com/a?b=1#c").is_some());
    }

    #[test]
    fn refuses_other_schemes_and_bad_input() {
        for bad in ["javascript:alert(1)", "file:///etc/passwd", "folio://page/1", "data:text/html,hi", "mailto:a@b.c", "ftp://x.y", "", "https://", "https:///path", "https://a b.com", "https://x.com/\nopen", "//x.com"] {
            assert!(checked_web_link(bad).is_none(), "{bad}");
        }
        assert!(checked_web_link(&format!("https://x.com/{}", "a".repeat(5000))).is_none());
    }

    #[test]
    fn accepts_a_long_non_english_link_that_a_page_can_store() {
        let link = format!("https://bn.wikipedia.org/wiki/{}", "\u{0995}".repeat(1970));
        assert!(checked_web_link(&link).is_some());
    }
}
