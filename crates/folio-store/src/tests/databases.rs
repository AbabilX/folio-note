use super::{first_space, new_store};
use crate::{FieldOption, Store};
use rusqlite::OptionalExtension;

pub fn new_database(store: &Store, title: &str) -> i64 {
    store.create_database(first_space(store), None, title).unwrap().id
}

pub fn add_row(store: &Store, database_id: i64, title: &str) -> i64 {
    let space = store.get_node(database_id).unwrap().space_id;
    store.create_node(space, Some(database_id), "page", title, None).unwrap().id
}

pub fn add_field(store: &Store, database_id: i64, name: &str, kind: &str) -> i64 {
    store.add_database_field(database_id, name, kind).unwrap().id
}

pub fn option(id: i64, name: &str) -> FieldOption {
    FieldOption { id, name: name.to_string(), color: "red".to_string() }
}

pub fn add_choice_field(store: &Store, database_id: i64, name: &str, kind: &str) -> i64 {
    let id = add_field(store, database_id, name, kind);
    store.update_database_field(id, name, &[option(1, "High"), option(2, "Low"), option(3, "মাঝারি")]).unwrap();
    id
}

pub fn value_of(store: &Store, page_id: i64, field_id: i64) -> Option<String> {
    let sql = "SELECT value FROM database_values WHERE page_id = ?1 AND field_id = ?2";
    store.conn.query_row(sql, [page_id, field_id], |row| row.get(0)).optional().unwrap()
}

pub fn count(store: &Store, table: &str) -> i64 {
    store.conn.query_row(&format!("SELECT COUNT(*) FROM {table}"), [], |row| row.get(0)).unwrap()
}

pub fn make_old(store: &Store, id: i64) {
    store.conn.execute("UPDATE nodes SET updated_at = 1 WHERE id = ?1", [id]).unwrap();
}

pub fn was_edited(store: &Store, id: i64) -> bool {
    store.get_node(id).unwrap().updated_at > 1
}

#[test]
fn a_new_database_is_a_page_with_one_table_view() {
    let store = new_store();
    let space = first_space(&store);
    let parent = store.create_node(space, None, "page", "Home", None).unwrap().id;
    let node = store.create_database(space, Some(parent), "  বইয়ের তালিকা ").unwrap();
    assert_eq!((node.kind.as_str(), node.title.as_str(), node.parent_id), ("page", "বইয়ের তালিকা", Some(parent)));
    let snapshot = store.get_database(node.id).unwrap();
    let views: Vec<_> = snapshot.views.iter().map(|view| (view.name.as_str(), view.kind.as_str(), view.config.as_str())).collect();
    assert_eq!(views, vec![("Table", "table", "{}")]);
    assert!(snapshot.fields.is_empty() && snapshot.rows.is_empty());
    assert_eq!(store.list_databases().unwrap(), vec![node.id]);
    assert_eq!(store.get_page(node.id).unwrap().content, "");
}

#[test]
fn a_refused_database_leaves_no_page_behind() {
    let store = new_store();
    let space = first_space(&store);
    assert!(store.create_database(space, Some(9999), "X").is_err());
    assert!(store.create_database(9999, None, "X").is_err());
    let mut parent = None;
    for _ in 0..crate::MAX_DEPTH {
        parent = Some(store.create_node(space, parent, "page", "Level", None).unwrap().id);
    }
    assert!(store.create_database(space, parent, "Too deep").unwrap_err().contains("levels deep"));
    assert_eq!(count(&store, "nodes"), crate::MAX_DEPTH);
    assert_eq!(count(&store, "databases"), 0);
}

#[test]
fn a_page_becomes_a_database_and_its_children_become_rows() {
    let store = new_store();
    let space = first_space(&store);
    let page = store.create_node(space, None, "page", "Books", None).unwrap().id;
    store.save_page(page, "kept body").unwrap();
    let child = store.create_node(space, Some(page), "page", "Pather Panchali", None).unwrap().id;
    make_old(&store, page);
    assert_eq!(store.make_database(page).unwrap().id, page);
    assert!(was_edited(&store, page));
    let snapshot = store.get_database(page).unwrap();
    assert_eq!(snapshot.rows.iter().map(|row| row.node.id).collect::<Vec<_>>(), vec![child]);
    assert_eq!(store.get_page(page).unwrap().content, "kept body");
}

#[test]
fn making_a_database_twice_changes_nothing() {
    let store = new_store();
    let id = new_database(&store, "Books");
    add_field(&store, id, "Author", "text");
    make_old(&store, id);
    store.set_locked(id, true).unwrap();
    store.make_database(id).unwrap();
    let snapshot = store.get_database(id).unwrap();
    assert_eq!((snapshot.fields.len(), snapshot.views.len()), (1, 1));
    assert!(!was_edited(&store, id));
}

#[test]
fn only_a_live_unlocked_page_becomes_a_database() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "F", None).unwrap().id;
    assert!(store.make_database(folder).unwrap_err().contains("page"));
    let page = store.create_node(space, None, "page", "P", None).unwrap().id;
    store.set_locked(page, true).unwrap();
    assert!(store.make_database(page).unwrap_err().contains("locked"));
    store.set_locked(page, false).unwrap();
    store.trash_node(page).unwrap();
    assert!(store.make_database(page).is_err());
    assert!(store.make_database(9999).is_err());
    assert_eq!(count(&store, "databases"), 0);
}

#[test]
fn a_plain_page_is_refused_where_a_database_is_needed() {
    let store = new_store();
    let page = store.create_node(first_space(&store), None, "page", "P", None).unwrap().id;
    assert!(store.get_database(page).is_err());
    assert!(store.add_database_field(page, "A", "text").is_err());
    assert!(store.add_database_view(page, "table", "A", "{}").is_err());
    assert!(store.get_database(9999).is_err());
}
