pub const LABEL_PREFIX: &str = "preview-";
/// At most this many preview windows at once; later ones stay queued (and folio-mcp
/// refuses past its own pending limit) until the user closes some.
pub const MAX_OPEN_PREVIEWS: usize = 5;

pub fn room_for_more(open_windows: usize) -> bool {
    open_windows < MAX_OPEN_PREVIEWS
}

pub fn preview_label(key: u64) -> String {
    format!("{LABEL_PREFIX}{key}")
}

pub fn key_from_label(label: &str) -> Option<u64> {
    let digits = label.strip_prefix(LABEL_PREFIX)?;
    if digits.is_empty() || !digits.bytes().all(|byte| byte.is_ascii_digit()) {
        return None;
    }
    digits.parse().ok()
}

/// The watcher looks for new previews on the first pass and whenever the database changed.
pub fn should_look(last_version: Option<i64>, version: i64) -> bool {
    last_version != Some(version)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_label_round_trips_to_its_key() {
        assert_eq!(preview_label(7), "preview-7");
        assert_eq!(key_from_label(&preview_label(42)), Some(42));
    }

    #[test]
    fn other_windows_are_not_previews() {
        for label in ["main", "capture", "page-3-99", "preview-", "preview-x", "preview--1", "xpreview-1"] {
            assert_eq!(key_from_label(label), None, "{label}");
        }
    }

    #[test]
    fn new_windows_wait_while_five_are_open() {
        assert!(room_for_more(0));
        assert!(room_for_more(MAX_OPEN_PREVIEWS - 1));
        assert!(!room_for_more(MAX_OPEN_PREVIEWS));
    }

    #[test]
    fn look_on_the_first_pass_and_after_a_change_only() {
        assert!(should_look(None, 3));
        assert!(should_look(Some(3), 4));
        assert!(!should_look(Some(3), 3));
    }
}
