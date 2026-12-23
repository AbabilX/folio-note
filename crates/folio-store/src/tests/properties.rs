use super::{first_space, new_store};
use crate::{PageProperties, PropertiesChange, Store};

pub fn new_page(store: &Store, title: &str) -> i64 {
    store.create_node(first_space(store), None, "page", title, None).unwrap().id
}

pub fn change(json: &str) -> PropertiesChange {
    serde_json::from_str(json).unwrap()
}

pub fn filled(store: &Store, id: i64) -> PageProperties {
    let all = r#"{"tags":["Work","বাংলা"],"status":"doing","date":"2026-12-22","url":"https://example.com/a"}"#;
    store.set_page_properties(id, &change(all)).unwrap()
}

#[test]
fn a_new_page_has_empty_properties() {
    let store = new_store();
    let id = new_page(&store, "P");
    assert_eq!(store.page_properties(id).unwrap(), PageProperties::default());
}

#[test]
fn a_change_is_saved_and_read_back() {
    let store = new_store();
    let id = new_page(&store, "P");
    let saved = filled(&store, id);
    assert_eq!(store.page_properties(id).unwrap(), saved);
    assert_eq!(saved.tags, vec!["Work", "বাংলা"]);
    assert_eq!(saved.status, "doing");
    assert_eq!(saved.date.as_deref(), Some("2026-12-22"));
    assert_eq!(saved.url.as_deref(), Some("https://example.com/a"));
}

#[test]
fn a_field_left_out_stays() {
    let store = new_store();
    let id = new_page(&store, "P");
    let before = filled(&store, id);
    let after = store.set_page_properties(id, &change(r#"{"status":"done"}"#)).unwrap();
    assert_eq!(after, PageProperties { status: "done".to_string(), ..before });
}

#[test]
fn empty_values_and_null_clear_fields() {
    let store = new_store();
    let id = new_page(&store, "P");
    for cleared in [r#"{"tags":[],"status":"","date":"","url":""}"#, r#"{"tags":null,"status":null,"date":null,"url":null}"#] {
        filled(&store, id);
        assert_eq!(store.set_page_properties(id, &change(cleared)).unwrap(), PageProperties::default(), "{cleared}");
    }
}

#[test]
fn one_bad_field_changes_nothing() {
    let store = new_store();
    let id = new_page(&store, "P");
    let before = filled(&store, id);
    let mixed = change(r#"{"tags":["new"],"status":"done","date":"2026-02-30"}"#);
    assert!(store.set_page_properties(id, &mixed).is_err());
    assert_eq!(store.page_properties(id).unwrap(), before);
}

#[test]
fn only_live_unlocked_pages_take_a_change() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "F", None).unwrap().id;
    assert!(store.set_page_properties(folder, &change(r#"{"status":"todo"}"#)).unwrap_err().contains("page"));
    assert!(store.page_properties(folder).is_err());
    assert!(store.page_properties(9999).is_err());
    let id = new_page(&store, "P");
    store.set_locked(id, true).unwrap();
    assert!(store.set_page_properties(id, &change(r#"{"status":"todo"}"#)).unwrap_err().contains("locked"));
    assert_eq!(store.page_properties(id).unwrap(), PageProperties::default());
    store.set_locked(id, false).unwrap();
    store.trash_node(id).unwrap();
    assert!(store.set_page_properties(id, &change(r#"{"status":"todo"}"#)).is_err());
}

#[test]
fn a_real_change_updates_the_edit_time() {
    let store = new_store();
    let id = new_page(&store, "P");
    store.conn.execute("UPDATE nodes SET updated_at = 1 WHERE id = ?1", [id]).unwrap();
    store.set_page_properties(id, &change("{}")).unwrap();
    assert_eq!(store.get_node(id).unwrap().updated_at, 1);
    store.set_page_properties(id, &change(r#"{"status":"todo"}"#)).unwrap();
    assert!(store.get_node(id).unwrap().updated_at > 1);
}
