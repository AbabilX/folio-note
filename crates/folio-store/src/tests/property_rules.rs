use super::new_store;
use super::properties::{change, new_page};
use crate::{PageProperties, PropertiesChange, Result, Store};

fn set_tags(store: &Store, id: i64, tags: &[&str]) -> Result<PageProperties> {
    let tags = tags.iter().map(|tag| tag.to_string()).collect();
    store.set_page_properties(id, &PropertiesChange { tags: Some(tags), ..Default::default() })
}

#[test]
fn tags_are_tidied_and_the_first_spelling_wins() {
    let store = new_store();
    let id = new_page(&store, "P");
    let saved = set_tags(&store, id, &["  #Deep    Work ", "deep work", "# idea", "##two", "ÉCOLE", "école"]).unwrap();
    assert_eq!(saved.tags, vec!["Deep Work", "idea", "#two", "ÉCOLE"]);
}

#[test]
fn bad_tags_are_refused() {
    let store = new_store();
    let id = new_page(&store, "P");
    let long = "a".repeat(41);
    let bad = ["", "   ", "#", "a,b", "a\nb", "a\tb", "\nab", "a\u{2028}b", "a\u{200b}b", "a\u{202e}b", "\u{feff}ab", "a\u{200d}b", "\u{3164}", long.as_str()];
    for tag in bad {
        assert!(set_tags(&store, id, &[tag]).is_err(), "accepted {tag:?}");
    }
    assert!(set_tags(&store, id, &["ক".repeat(40).as_str()]).is_ok());
}

#[test]
fn a_page_holds_twenty_tags_at_most() {
    let store = new_store();
    let id = new_page(&store, "P");
    let names: Vec<String> = (0..21).map(|number| format!("t{number}")).collect();
    let mut tags: Vec<&str> = names.iter().map(String::as_str).collect();
    assert!(set_tags(&store, id, &tags).unwrap_err().contains("20"));
    tags[20] = "T0";
    assert_eq!(set_tags(&store, id, &tags).unwrap().tags.len(), 20);
}

#[test]
fn bangla_written_both_ways_is_one_tag() {
    let store = new_store();
    let id = new_page(&store, "P");
    let pairs = [("\u{0995}\u{09cb}", "\u{0995}\u{09c7}\u{09be}"), ("\u{09ae}\u{09cc}", "\u{09ae}\u{09c7}\u{09d7}"), ("\u{09dc}", "\u{09a1}\u{09bc}"), ("\u{09dd}", "\u{09a2}\u{09bc}"), ("\u{09df}", "\u{09af}\u{09bc}")];
    for (composed, decomposed) in pairs {
        assert_eq!(set_tags(&store, id, &[composed, decomposed]).unwrap().tags, vec![composed]);
    }
}

#[test]
fn bangla_joiners_beside_a_hasant_are_allowed() {
    let store = new_store();
    let id = new_page(&store, "P");
    let words = ["\u{09b0}\u{200d}\u{09cd}\u{09af}\u{09be}\u{09ac}", "\u{0989}\u{09a6}\u{09cd}\u{200c}\u{09af}\u{09cb}\u{0997}"];
    assert_eq!(set_tags(&store, id, &words).unwrap().tags, words);
}

#[test]
fn status_date_and_url_rules() {
    let store = new_store();
    let id = new_page(&store, "P");
    let long = format!("https://x.com/{}", "a".repeat(2000));
    let bad = [
        ("status", vec!["Done", "later", " todo"]),
        ("date", vec!["2026-02-29", "1899-12-31", "3000-01-01", "2026-1-1", "today", " 2026-01-01"]),
        ("url", vec!["ftp://x.com", "javascript:alert(1)", "file:///etc/passwd", "x.com", "https://", "https:///a", "https://a b.com", "https://x.com/\n", "https://x.com/\u{202e}", long.as_str()]),
    ];
    for (field, values) in bad {
        for value in values {
            let text = serde_json::json!({ field: value }).to_string();
            assert!(store.set_page_properties(id, &change(&text)).is_err(), "accepted {text}");
        }
    }
    let good = change(r#"{"date":"2028-02-29","url":"HTTP://Example.com/?q=1#x"}"#);
    assert!(store.set_page_properties(id, &good).is_ok());
}
