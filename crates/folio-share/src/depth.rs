/// How deep a shared document may be nested, the whole object counted. The
/// server refuses more.
pub const MAX_DEPTH: usize = 200;

/// How deep the brackets of a JSON text go, without reading it as a value: a
/// very deep one could use up the stack.
pub fn json_depth(text: &[u8]) -> usize {
    let (mut depth, mut deepest) = (0usize, 0);
    let (mut in_text, mut escaped) = (false, false);
    for byte in text {
        match byte {
            _ if escaped => escaped = false,
            b'\\' if in_text => escaped = true,
            b'"' => in_text = !in_text,
            b'{' | b'[' if !in_text => {
                depth += 1;
                deepest = deepest.max(depth);
            }
            b'}' | b']' if !in_text => depth = depth.saturating_sub(1),
            _ => {}
        }
    }
    deepest
}

/// Reads JSON down to `MAX_DEPTH`. None when it is no JSON; an error when it is
/// deeper.
pub fn read_json(text: &[u8]) -> Result<Option<serde_json::Value>, TooDeep> {
    if json_depth(text) > MAX_DEPTH {
        return Err(TooDeep);
    }
    // The limit of serde_json itself is 128, less than a page may have.
    let mut reader = serde_json::Deserializer::from_slice(text);
    reader.disable_recursion_limit();
    let value = serde::Deserialize::deserialize(&mut reader).ok();
    Ok(value.filter(|_| reader.end().is_ok()))
}

#[derive(Debug, PartialEq, Eq)]
pub struct TooDeep;

#[cfg(test)]
mod tests {
    use super::{TooDeep, json_depth, read_json};

    #[test]
    fn counts_brackets_and_not_the_ones_in_text() {
        assert_eq!(json_depth(br#"{"a": [1, {"b": "[[[ \" [[["}], "c": []}"#), 3);
        assert_eq!(json_depth(b"7"), 0);
    }

    #[test]
    fn two_hundred_levels_are_read_and_one_more_is_not() {
        let nested = |levels: usize| format!("{}{}", "[".repeat(levels), "]".repeat(levels));
        assert!(read_json(nested(200).as_bytes()).unwrap().is_some());
        assert_eq!(read_json(nested(201).as_bytes()), Err(TooDeep));
        assert_eq!(read_json(nested(1_000_000).as_bytes()), Err(TooDeep));
        assert_eq!(read_json(b"[1] 2"), Ok(None));
        assert_eq!(read_json(b"{oops"), Ok(None));
    }
}
