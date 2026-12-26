const MAX_LINK_LENGTH: usize = 4096;
const SCHEME: &str = "mailto:";
const KEPT_PARTS: [&str; 2] = ["subject", "body"];

fn is_plain(c: char) -> bool {
    !c.is_whitespace() && !c.is_control() && !"\"'<>\\^`{|}".contains(c)
}

fn is_one_address(address: &str) -> bool {
    let Some((name, host)) = address.split_once('@') else { return false };
    let odd = |c: char| "@,;:/%&=".contains(c);
    !name.is_empty() && !name.starts_with('-') && !host.is_empty() && !name.contains(odd) && !host.contains(odd)
}

fn breaks_a_header(key: &str, value: &str) -> bool {
    let value = value.to_ascii_lowercase();
    key.eq_ignore_ascii_case("subject") && (value.contains("%0a") || value.contains("%0d"))
}

fn is_kept(part: &str) -> bool {
    let (key, value) = part.split_once('=').unwrap_or((part, ""));
    KEPT_PARTS.iter().any(|kept| key.eq_ignore_ascii_case(kept)) && !breaks_a_header(key, value)
}

pub fn checked_mail_link(link: &str) -> Option<String> {
    let link = link.trim();
    if link.chars().count() > MAX_LINK_LENGTH || !link.chars().all(is_plain) {
        return None;
    }
    let rest = link.get(..SCHEME.len()).filter(|start| start.eq_ignore_ascii_case(SCHEME)).map(|_| &link[SCHEME.len()..])?;
    let (address, query) = rest.split_once('?').unwrap_or((rest, ""));
    if !is_one_address(address) {
        return None;
    }
    let kept: Vec<&str> = query.split('&').filter(|part| is_kept(part)).collect();
    Some(if kept.is_empty() { format!("{SCHEME}{address}") } else { format!("{SCHEME}{address}?{}", kept.join("&")) })
}

#[cfg(test)]
mod tests {
    use super::checked_mail_link;

    #[test]
    fn accepts_one_address_with_subject_and_text() {
        assert_eq!(checked_mail_link(" MailTo:me+notes@example.com ").as_deref(), Some("mailto:me+notes@example.com"));
        let link = "mailto:a@b.c?subject=Hi%20there&body=one%0Atwo";
        assert_eq!(checked_mail_link(link).as_deref(), Some(link));
        assert!(checked_mail_link("mailto:রহিম@উদাহরণ.বাংলা").is_some());
    }

    #[test]
    fn drops_hidden_receivers_files_and_broken_headers() {
        let link = "mailto:a@b.c?bcc=x@y.z&cc=x@y.z&to=x@y.z&attach=/etc/passwd&Attachment=/x&subject=ok";
        assert_eq!(checked_mail_link(link).as_deref(), Some("mailto:a@b.c?subject=ok"));
        assert_eq!(checked_mail_link("mailto:a@b.c?subject=x%0D%0ABcc:q@r.s").as_deref(), Some("mailto:a@b.c"));
    }

    #[test]
    fn refuses_everything_else() {
        for bad in ["", "mailto:", "mailto:a", "mailto:@b.c", "mailto:a@", "mailto:a@b.c,d@e.f", "mailto:a@b@c", "mailto:a%40b.c", "mailto:a%2Cx@b.c", "mailto:-x@b.c", "mailto:a b@c.d", "mailto:a@b.c\nx", "mailto:\"a\"@b.c", "mailto:a@b.c?body=`x`", "https://a@b.c", "javascript:alert(1)", "file:///etc/passwd", "বাংলা", "mailtoআ:a@b.c"] {
            assert!(checked_mail_link(bad).is_none(), "{bad:?}");
        }
        assert!(checked_mail_link(&format!("mailto:{}@b.c", "a".repeat(5000))).is_none());
    }
}
