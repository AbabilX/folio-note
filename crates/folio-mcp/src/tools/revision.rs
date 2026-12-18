use super::args;
use serde_json::Value;

const REVISION_LENGTH: usize = 12;

pub fn of(text: &str) -> String {
    folio_store::files::sha256_hex(text.as_bytes())[..REVISION_LENGTH].to_string()
}

pub fn check(arguments: &Value, text: &str, what: &str, lines: &str) -> Result<(), String> {
    let Some(expected) = args::optional_text(arguments, "if_revision")? else {
        return Ok(());
    };
    let current = of(text);
    if expected.trim() == current {
        return Ok(());
    }
    Err(format!(
        "{what} changed since you read it (your revision {expected}, now {current}). Nothing was changed. Re-read {lines} and try again."
    ))
}

#[cfg(test)]
mod tests {
    use super::{check, of};
    use serde_json::json;

    #[test]
    fn revision_is_short_and_stable() {
        assert_eq!(of("abc").len(), 12);
        assert_eq!(of("abc"), of("abc"));
        assert_ne!(of("abc"), of("abd"));
    }

    #[test]
    fn check_passes_without_or_with_a_matching_revision() {
        assert!(check(&json!({}), "x", "page 1", "lines 1-2").is_ok());
        assert!(check(&json!({"if_revision": of("x")}), "x", "page 1", "lines 1-2").is_ok());
        let refusal = check(&json!({"if_revision": "nope"}), "x", "page 1", "lines 1-2").unwrap_err();
        assert!(refusal.contains("page 1 changed") && refusal.contains("lines 1-2"));
    }
}
