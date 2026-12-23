use super::databases::option;
use crate::database_rules::{field_kind, field_name, option_name, options, usable_options, view_config, view_kind, view_name};
use crate::FieldOption;

#[test]
fn only_known_kinds_are_accepted() {
    for kind in ["text", "number", "select", "multi_select", "date", "checkbox", "url"] {
        assert_eq!(field_kind(kind), Ok(kind));
    }
    for kind in ["table", "board", "calendar", "gallery", "list"] {
        assert_eq!(view_kind(kind), Ok(kind));
    }
    for kind in ["", "Text", "formula", "text\n"] {
        assert!(field_kind(kind).is_err() && view_kind(kind).is_err(), "{kind:?}");
    }
}

#[test]
fn names_are_trimmed_and_measured_in_characters() {
    assert_eq!(field_name("  Due   date ").unwrap(), "Due date");
    assert_eq!(view_name("⚠️ আটকে আছে").unwrap(), "⚠️ আটকে আছে");
    assert_eq!(option_name("👨‍👩‍👧 Family").unwrap(), "👨‍👩‍👧 Family");
    assert!(field_name(&"অ".repeat(60)).is_ok());
    assert!(field_name(&"অ".repeat(61)).is_err());
    assert!(view_name(&"x".repeat(61)).is_err());
    assert!(option_name(&"x".repeat(40)).is_ok());
    assert!(option_name(&"x".repeat(41)).is_err());
    assert!(field_name(&"x".repeat(5_000_000)).is_err());
}

#[test]
fn hidden_or_empty_names_are_refused() {
    for name in ["", "   ", "\n", "a\nb", "a\tb", "a\u{0}b", "a\u{202e}b", "a\u{2066}b", "a\u{200b}b", "\u{200d}", "\u{3164}", "\u{fe0f} \u{200d}", "\u{feff}a"] {
        assert!(field_name(name).is_err(), "field {name:?}");
        assert!(view_name(name).is_err(), "view {name:?}");
        assert!(option_name(name).is_err(), "option {name:?}");
    }
}

#[test]
fn markup_in_a_name_stays_plain_text() {
    let name = "<img src=x onerror=alert(1)>";
    assert_eq!(field_name(name).unwrap(), name);
}

#[test]
fn options_need_their_own_id_name_and_a_known_colour() {
    let good = [option(1, "High"), option(7, " Low ")];
    let kept = options("select", &good).unwrap();
    assert_eq!(kept, vec![option(1, "High"), option(7, "Low")]);
    let bad: [Vec<FieldOption>; 6] = [
        vec![option(1, "A"), option(1, "B")],
        vec![option(1, "High"), option(2, "hIGH")],
        vec![option(0, "A")],
        vec![option(-1, "A")],
        vec![option(9_007_199_254_740_992, "A")],
        vec![FieldOption { color: "javascript:red".to_string(), ..option(1, "A") }],
    ];
    for values in bad {
        assert!(options("multi_select", &values).is_err(), "{values:?}");
    }
}

#[test]
fn a_field_has_at_most_a_hundred_options() {
    let many: Vec<FieldOption> = (1..=101).map(|id| option(id, &format!("Option {id}"))).collect();
    assert_eq!(options("select", &many[..100]).unwrap().len(), 100);
    assert!(options("select", &many).is_err());
    assert_eq!(usable_options("select", &many).len(), 100);
}

#[test]
fn only_select_fields_have_options() {
    assert!(options("text", &[]).unwrap().is_empty());
    assert!(options("text", &[option(1, "A")]).is_err());
    assert!(usable_options("number", &[option(1, "A")]).is_empty());
}

#[test]
fn usable_options_keeps_the_good_ones() {
    let mixed = [option(1, "High"), option(1, "Same id"), option(2, "high"), option(3, "a\u{202e}"), option(4, "Low")];
    assert_eq!(usable_options("select", &mixed), vec![option(1, "High"), option(4, "Low")]);
}

#[test]
fn a_view_config_is_a_json_object_of_limited_size() {
    let long = |length: usize| format!(r#"{{"a":"{}"}}"#, "অ".repeat(length));
    for config in ["{}", r#"{"sorts":[{"field":"f:1"}]}"#, long(19_992).as_str()] {
        assert!(view_config(config).is_ok());
    }
    let deep = format!(r#"{{"a":{}{}}}"#, "[".repeat(5_000), "]".repeat(5_000));
    for config in ["", "[]", "null", "5", "\"{}\"", "{", "{} {}", "{a:1}", r#"{"a":1e999}"#, r#"{"a":NaN}"#, long(19_993).as_str(), deep.as_str()] {
        assert!(view_config(config).is_err(), "accepted {}", config.chars().take(40).collect::<String>());
    }
}
