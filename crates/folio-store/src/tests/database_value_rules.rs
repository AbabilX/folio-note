use super::databases::option;
use crate::database_value_rules::{stored_value, usable_value};

fn stored(kind: &str, value: &str) -> Result<Option<String>, String> {
    stored_value(kind, &[option(1, "High"), option(2, "Low"), option(12, "Other")], value)
}

fn accepts(kind: &str, value: &str, expected: &str) {
    assert_eq!(stored(kind, value), Ok(Some(expected.to_string())), "{kind} {value:?}");
}

fn refuses(kind: &str, values: &[&str]) {
    for value in values {
        assert!(stored(kind, value).is_err(), "{kind} accepted {:?}", value.chars().take(40).collect::<String>());
    }
}

#[test]
fn an_empty_value_is_nothing_for_every_kind() {
    for kind in ["text", "number", "select", "multi_select", "date", "checkbox", "url"] {
        assert_eq!(stored(kind, ""), Ok(None), "{kind}");
    }
    assert_eq!(stored("text", "  \n "), Ok(None));
    assert_eq!(stored("multi_select", "[]"), Ok(None));
}

#[test]
fn text_is_kept_as_typed() {
    let bangla = "অ".repeat(2000);
    for value in ["Hello", " two\nlines ", "<script>alert(1)</script>", "'; DROP TABLE nodes; --", "👨‍👩‍👧 ক্\u{200d}ষ", "سلام\u{200f}", bangla.as_str()] {
        accepts("text", value, value);
    }
}

#[test]
fn long_or_hidden_text_is_refused() {
    let long = "x".repeat(2001);
    let huge = "x".repeat(20_000_000);
    refuses("text", &[&long, &huge, "a\u{0}b", "a\tb", "a\rb", "\u{1b}[31m", "a\u{85}b", "a\u{202e}b", "a\u{202a}b", "a\u{2066}b", "a\u{2069}b"]);
}

#[test]
fn a_number_is_a_plain_decimal() {
    let same = ["0", "7", "-12.5", "999999999999999", "0.0000000001", "-999999999999999.9999999999"];
    same.iter().for_each(|value| accepts("number", value, value));
    let cleaned = [("007", "7"), ("12.50", "12.5"), ("5.", "5"), (".5", "0.5"), ("-.5", "-0.5"), ("-0", "0"), ("-0.00", "0"), ("000", "0"), (" 5 ", "5"), ("1.000", "1")];
    cleaned.iter().for_each(|(value, expected)| accepts("number", value, expected));
}

#[test]
fn everything_else_is_not_a_number() {
    let huge = "9".repeat(5_000_000);
    refuses(
        "number",
        &["NaN", "nan", "inf", "-Infinity", "1e999", "1e5", "0x10", "+5", "--5", "-", ".", "-.", "1,000", "1 000", "1.2.3", "১২", "５", "abc", "5\u{0}", "\u{202e}5", "1000000000000000", "0.12345678901", &huge],
    );
}

#[test]
fn a_select_value_is_an_option_of_the_field() {
    accepts("select", "1", "1");
    accepts("select", "12", "12");
    refuses("select", &["3", "High", "01", " 1", "1.0", "-1", "[1]", "99999999999999999999999"]);
}

#[test]
fn a_multi_select_keeps_the_order_and_drops_repeats() {
    accepts("multi_select", "[2, 1]", "[2,1]");
    accepts("multi_select", "[12,1,12,1]", "[12,1]");
    let deep = "[".repeat(100_000);
    refuses("multi_select", &["1", "[3]", "[1,3]", "[\"1\"]", "[1.5]", "[null]", "{}", "[1", "null", "NaN", "[1e999]", "[1] x", &deep]);
}

#[test]
fn date_and_url_follow_the_page_property_rules() {
    accepts("date", "2028-02-29", "2028-02-29");
    refuses("date", &["2026-02-29", "2026-1-2", "tomorrow", "2026-12-24T10:00", "3000-01-01", "২০২৬-১২-২৪"]);
    accepts("url", "https://example.com/ক?a=1#b", "https://example.com/ক?a=1#b");
    refuses("url", &["javascript:alert(1)", "example.com", "file:///etc/passwd", "https://", "https://a b", "https://a.com/\u{202e}"]);
}

#[test]
fn a_checkbox_is_one_or_nothing() {
    accepts("checkbox", "1", "1");
    refuses("checkbox", &["0", "true", "2", " 1", "on"]);
}

#[test]
fn an_unknown_kind_takes_no_value() {
    refuses("formula", &["1", "x"]);
}

#[test]
fn a_usable_value_keeps_what_still_fits() {
    let options = [option(2, "Low")];
    assert_eq!(usable_value("multi_select", &options, "[1,2,3]"), Some("[2]".to_string()));
    assert_eq!(usable_value("multi_select", &options, "[1,3]"), None);
    assert_eq!(usable_value("multi_select", &options, "broken"), None);
    assert_eq!(usable_value("select", &options, "1"), None);
    assert_eq!(usable_value("number", &options, "1e999"), None);
    assert_eq!(usable_value("text", &options, "kept"), Some("kept".to_string()));
}
