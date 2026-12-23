use super::properties::{change, new_page};
use super::{first_space, new_store};
use crate::{PageFilter, Store, TagCount};

fn tagged(store: &Store, title: &str, json: &str) -> i64 {
    let id = new_page(store, title);
    store.set_page_properties(id, &change(json)).unwrap();
    id
}

fn counts(list: Vec<TagCount>) -> Vec<(String, i64)> {
    list.into_iter().map(|item| (item.tag, item.count)).collect()
}

fn found(store: &Store, filter: PageFilter) -> Vec<String> {
    store.find_pages(&filter).unwrap().into_iter().map(|node| node.title).collect()
}

fn by_tag(tag: &str) -> PageFilter {
    PageFilter { tag: Some(tag.to_string()), ..Default::default() }
}

fn pair(tag: &str, count: i64) -> (String, i64) {
    (tag.to_string(), count)
}

#[test]
fn tags_are_listed_most_used_first_then_by_name() {
    let store = new_store();
    tagged(&store, "A", r#"{"tags":["Zebra","beta"]}"#);
    tagged(&store, "B", r#"{"tags":["zebra","Alpha"]}"#);
    assert_eq!(counts(store.list_tags(None).unwrap()), vec![pair("Zebra", 2), pair("Alpha", 1), pair("beta", 1)]);
}

#[test]
fn tags_and_pages_can_be_narrowed_to_one_space() {
    let store = new_store();
    let other = store.create_space("Work", "").unwrap().id;
    tagged(&store, "Here", r#"{"tags":["x"]}"#);
    assert!(store.list_tags(Some(other)).unwrap().is_empty());
    assert_eq!(store.list_tags(Some(first_space(&store))).unwrap().len(), 1);
    let elsewhere = PageFilter { space_id: Some(other), ..by_tag("x") };
    assert!(found(&store, elsewhere).is_empty());
    assert!(store.list_tags(Some(9999)).is_err());
}

#[test]
fn pages_are_found_by_tag_and_status_newest_first() {
    let store = new_store();
    let old = tagged(&store, "Old", r#"{"tags":["Plan"],"status":"todo"}"#);
    let new = tagged(&store, "New", r#"{"tags":["plan"],"status":"done"}"#);
    store.conn.execute("UPDATE nodes SET updated_at = ?1 WHERE id = ?1", [old]).unwrap();
    store.conn.execute("UPDATE nodes SET updated_at = ?1 WHERE id = ?1", [new]).unwrap();
    assert_eq!(found(&store, by_tag(" #PLAN ")), vec!["New", "Old"]);
    let todo = PageFilter { status: Some("todo".to_string()), ..Default::default() };
    assert_eq!(found(&store, todo), vec!["Old"]);
    let both = PageFilter { status: Some("done".to_string()), ..by_tag("plan") };
    assert_eq!(found(&store, both), vec!["New"]);
    assert_eq!(found(&store, PageFilter { limit: Some(0), ..Default::default() }), vec!["New"]);
    assert_eq!(found(&store, PageFilter::default()), vec!["New", "Old"]);
    assert!(store.find_pages(&by_tag("a,b")).is_err());
    assert!(store.find_pages(&PageFilter { status: Some("later".to_string()), ..Default::default() }).is_err());
}

#[test]
fn a_search_returns_two_hundred_pages_at_most() {
    let store = new_store();
    for number in 0..205 {
        new_page(&store, &number.to_string());
    }
    assert_eq!(found(&store, PageFilter::default()).len(), 200);
    assert_eq!(found(&store, PageFilter { limit: Some(5000), ..Default::default() }).len(), 200);
}

#[test]
fn a_tag_is_found_however_bangla_was_typed() {
    let store = new_store();
    tagged(&store, "A", "{\"tags\":[\"\u{0995}\u{09cb}\"]}");
    tagged(&store, "B", "{\"tags\":[\"\u{0995}\u{09c7}\u{09be}\"]}");
    assert_eq!(found(&store, by_tag("\u{0995}\u{09c7}\u{09be}")).len(), 2);
    assert_eq!(counts(store.list_tags(None).unwrap()), vec![pair("\u{0995}\u{09cb}", 2)]);
}

#[test]
fn trashed_pages_drop_out_and_return_on_restore() {
    let store = new_store();
    let id = tagged(&store, "A", r#"{"tags":["x"]}"#);
    store.trash_node(id).unwrap();
    assert!(store.list_tags(None).unwrap().is_empty());
    assert!(found(&store, by_tag("x")).is_empty());
    store.restore_node(id).unwrap();
    assert_eq!(counts(store.list_tags(None).unwrap()), vec![pair("x", 1)]);
    assert_eq!(found(&store, by_tag("x")), vec!["A"]);
}
