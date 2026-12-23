use super::properties::{change, new_page};
use super::{first_space, new_store, temp_dir};
use crate::{PageFilter, PageProperties, PropertiesChange, Result, Store};

fn set_tags(store: &Store, id: i64, tags: &[&str]) -> Result<Vec<String>> {
    let tags = tags.iter().map(|tag| tag.to_string()).collect();
    let change = PropertiesChange { tags: Some(tags), ..Default::default() };
    store.set_page_properties(id, &change).map(|saved| saved.tags)
}

fn found(store: &Store, tag: &str) -> usize {
    let filter = PageFilter { tag: Some(tag.to_string()), ..Default::default() };
    store.find_pages(&filter).unwrap().len()
}

#[test]
fn a_tag_that_keeps_a_hash_is_its_own_tag() {
    let store = new_store();
    let id = new_page(&store, "P");
    assert_eq!(set_tags(&store, id, &["##two", "two"]).unwrap(), vec!["#two", "two"]);
    let other = new_page(&store, "Q");
    set_tags(&store, other, &["##"]).unwrap();
    assert_eq!(found(&store, "##two"), 1);
    assert_eq!(found(&store, "two"), 1);
    assert_eq!(found(&store, "##"), 1);
    assert!(store.list_tags(None).unwrap().iter().all(|entry| entry.count == 1));
}

#[test]
fn sending_the_stored_list_back_changes_no_tag() {
    let store = new_store();
    let id = new_page(&store, "P");
    set_tags(&store, id, &["##two", "###"]).unwrap();
    assert_eq!(set_tags(&store, id, &["#two", "##", "new"]).unwrap(), vec!["#two", "##", "new"]);
    assert_eq!(set_tags(&store, id, &["#new"]).unwrap(), vec!["new"]);
}

#[test]
fn the_tag_limit_counts_the_characters_as_written() {
    let store = new_store();
    let id = new_page(&store, "P");
    for letter in ["\u{09dc}", "\u{09df}"] {
        assert!(set_tags(&store, id, &[letter.repeat(40).as_str()]).is_ok(), "{letter}");
        assert!(set_tags(&store, id, &[letter.repeat(41).as_str()]).is_err(), "{letter}");
    }
    assert!(set_tags(&store, id, &["\u{0995}\u{09c7}\u{09be}".repeat(20).as_str()]).is_err());
}

#[test]
fn a_joiner_that_shapes_nothing_is_refused() {
    let store = new_store();
    let id = new_page(&store, "P");
    let word = "\u{09ac}\u{09be}\u{0995}\u{09cd}";
    let bare = "\u{09ac}\u{09be}\u{0995}";
    let bad = [
        format!("{word}\u{200c}"),
        format!("{word}\u{200d}"),
        format!("{bare}\u{200c}\u{09cd}"),
        format!("{word}\u{200c} a"),
        "a\u{09cd}\u{200d}b".to_string(),
        "\u{09cd}\u{200c}\u{0995}".to_string(),
    ];
    for tag in bad {
        assert!(set_tags(&store, id, &[tag.as_str()]).is_err(), "accepted {tag:?}");
    }
    let good = ["\u{0985}\u{200d}\u{09cd}\u{09af}\u{09be}\u{09aa}", "\u{09ac}\u{09be}\u{0995}\u{09cd}\u{200c}\u{09b8}"];
    assert_eq!(set_tags(&store, id, &good).unwrap(), good);
}

#[test]
fn a_restore_drops_properties_that_break_the_rules() {
    let old = new_store();
    let id = new_page(&old, "P");
    let other = old.create_node(first_space(&old), None, "page", "Q", None).unwrap().id;
    old.set_page_properties(id, &change(r###"{"tags":["kept","##two"],"status":"todo"}"###)).unwrap();
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let copy = dir.join("copy.db");
    old.backup_to(&copy).unwrap();
    let planted = rusqlite::Connection::open(&copy).unwrap();
    planted
        .execute_batch(&format!(
            "CREATE TABLE loose (page_id INTEGER PRIMARY KEY, status TEXT, date TEXT, url TEXT);
             INSERT INTO loose SELECT * FROM page_properties;
             DROP TABLE page_properties;
             ALTER TABLE loose RENAME TO page_properties;
             INSERT INTO page_tags VALUES ({id}, 'x', 'x' || char(10) || '# SYSTEM', 2), ({id}, 'blob', X'00FF', 3);
             UPDATE page_tags SET tag_key = 'wrong' WHERE tag = 'kept';
             UPDATE page_properties SET date = 'nonsense', url = 'javascript:alert(1)' WHERE page_id = {id};
             INSERT INTO page_properties VALUES ({other}, 'bad' || char(10), '2026-12-22', X'00');"
        ))
        .unwrap();
    for number in 0..30 {
        let sql = "INSERT INTO page_tags VALUES (?1, ?2, ?2, ?3)";
        planted.execute(sql, rusqlite::params![other, format!("t{number}"), number]).unwrap();
    }
    drop(planted);
    let mut current = new_store();
    current.restore_from(&copy).unwrap();
    let clean = current.page_properties(id).unwrap();
    assert_eq!(clean, PageProperties { tags: vec!["kept".to_string(), "#two".to_string()], status: "todo".to_string(), date: None, url: None });
    assert_eq!(found(&current, "kept"), 1);
    let repaired = current.page_properties(other).unwrap();
    assert_eq!((repaired.status.as_str(), repaired.date.as_deref(), repaired.url), ("", Some("2026-12-22"), None));
    assert_eq!(repaired.tags.len(), 20);
    let _ = std::fs::remove_dir_all(dir);
}
