use url::Url;

pub const LINK_SITE: &str = "https://docs.ababilx.com";
const DEEP_LINK: &str = "folionote://share/";
const CODE_LENGTH: usize = 10;

/// Ten letters and digits without the ones that look alike (i, l, o, 0, 1).
pub fn is_code(text: &str) -> bool {
    let fits = |letter: u8| matches!(letter, b'a'..=b'h' | b'j' | b'k' | b'm' | b'n' | b'p'..=b'z' | b'2'..=b'9');
    text.len() == CODE_LENGTH && text.bytes().all(fits)
}

/// The code of `folionote://share/<code>`. Anything more in the address and it
/// is refused.
pub fn code_from_deep_link(link: &str) -> Option<String> {
    link.strip_prefix(DEEP_LINK).filter(|code| is_code(code)).map(str::to_string)
}

/// The code of a link that a person pasted.
pub fn code_from_text(text: &str) -> Option<String> {
    let text = text.trim();
    if let Some(code) = code_from_deep_link(text) {
        return Some(code);
    }
    let address = if text.contains("://") { text.to_string() } else { format!("https://{text}") };
    let url = Url::parse(&address).ok()?;
    let ours = url.origin() == Url::parse(LINK_SITE).ok()?.origin() && url.username().is_empty() && url.password().is_none();
    let path = url.path().trim_start_matches('/').trim_end_matches('/');
    (ours && is_code(path)).then(|| path.to_string())
}

#[cfg(test)]
mod tests {
    use super::{code_from_deep_link, code_from_text};

    const CODE: &str = "abcdefghjk";

    #[test]
    fn a_deep_link_holds_the_code_and_nothing_else() {
        assert_eq!(code_from_deep_link("folionote://share/abcdefghjk").as_deref(), Some(CODE));
        let evil = [
            "folionote://share/", "folionote://share/abcdefghj", "folionote://share/abcdefghjkm", "folionote://share/abcdefghj1",
            "folionote://share/ABCDEFGHJK", "folionote://share/abcdefghjk/", "folionote://share/abcdefghjk?x=1", "folionote://share/abcdefghjk#a",
            "folionote://share/../abcdef", "folionote://shares/abcdefghjk", "folionote://x@share/abcdefghjk", "folionote:abcdefghjk",
            " folionote://share/abcdefghjk", "folionote://share/abcdefghjk\n", "https://docs.ababilx.com/abcdefghjk", "folionote://share/abcdefghjক", "",
        ];
        for link in evil {
            assert_eq!(code_from_deep_link(link), None, "{link}");
        }
    }

    #[test]
    fn a_pasted_link_must_be_of_our_site() {
        for text in ["https://docs.ababilx.com/abcdefghjk", " docs.ababilx.com/abcdefghjk\n", "https://docs.ababilx.com/abcdefghjk/?from=mail#top", "folionote://share/abcdefghjk"] {
            assert_eq!(code_from_text(text).as_deref(), Some(CODE), "{text}");
        }
        let evil = [
            "http://docs.ababilx.com/abcdefghjk", "https://docs.ababilx.com.evil.com/abcdefghjk", "https://evil.com/docs.ababilx.com/abcdefghjk",
            "https://docs.ababilx.com@evil.com/abcdefghjk", "https://docs.ababilx.com:8443/abcdefghjk", "https://docs.ababilx.com/a/abcdefghjk",
            "https://user@docs.ababilx.com/abcdefghjk", "https://docs.ababilx.com/", "abcdefghjk", "file:///abcdefghjk", "",
        ];
        for text in evil {
            assert_eq!(code_from_text(text), None, "{text}");
        }
    }
}
