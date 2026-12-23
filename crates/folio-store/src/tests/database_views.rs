use super::databases::{make_old, new_database, was_edited};
use super::new_store;
use crate::{DatabaseViewInfo, Store};

fn views(store: &Store, database_id: i64) -> Vec<DatabaseViewInfo> {
    store.get_database(database_id).unwrap().views
}

fn names(store: &Store, database_id: i64) -> Vec<String> {
    views(store, database_id).into_iter().map(|view| view.name).collect()
}

#[test]
fn a_view_is_added_and_changed() {
    let store = new_store();
    let database = new_database(&store, "Books");
    make_old(&store, database);
    let view = store.add_database_view(database, "board", " বোর্ড ", r#"{"group":"status"}"#).unwrap();
    assert_eq!((view.kind.as_str(), view.name.as_str(), view.position), ("board", "বোর্ড", 1));
    assert!(was_edited(&store, database));
    let changed = store.update_database_view(view.id, "By status", r#"{"group":"tags"}"#).unwrap();
    assert_eq!((changed.name.as_str(), changed.config.as_str(), changed.kind.as_str()), ("By status", r#"{"group":"tags"}"#, "board"));
    assert_eq!(views(&store, database)[1], changed);
    make_old(&store, database);
    store.update_database_view(view.id, "By status", r#"{"group":"tags"}"#).unwrap();
    assert!(!was_edited(&store, database));
}

#[test]
fn a_bad_view_changes_nothing() {
    let store = new_store();
    let database = new_database(&store, "Books");
    let before = views(&store, database);
    make_old(&store, database);
    assert!(store.add_database_view(database, "timeline", "T", "{}").is_err());
    assert!(store.add_database_view(database, "table", "", "{}").is_err());
    assert!(store.add_database_view(database, "table", "T", "[]").is_err());
    assert!(store.update_database_view(before[0].id, "T", "not json").is_err());
    assert!(store.update_database_view(before[0].id, "\u{200b}", "{}").is_err());
    assert!(store.update_database_view(9999, "T", "{}").is_err());
    assert_eq!(views(&store, database), before);
    assert!(!was_edited(&store, database));
}

#[test]
fn a_database_has_at_most_thirty_views() {
    let store = new_store();
    let database = new_database(&store, "Books");
    for number in 1..30 {
        store.add_database_view(database, "list", &format!("View {number}"), "{}").unwrap();
    }
    assert!(store.add_database_view(database, "list", "One more", "{}").unwrap_err().contains("30"));
}

#[test]
fn views_move() {
    let store = new_store();
    let database = new_database(&store, "Books");
    store.add_database_view(database, "board", "Board", "{}").unwrap();
    let list = store.add_database_view(database, "list", "List", "{}").unwrap().id;
    store.move_database_view(list, 0).unwrap();
    assert_eq!(names(&store, database), vec!["List", "Table", "Board"]);
    store.move_database_view(list, 99).unwrap();
    assert_eq!(names(&store, database), vec!["Table", "Board", "List"]);
}

#[test]
fn the_last_view_stays() {
    let store = new_store();
    let database = new_database(&store, "Books");
    let table = views(&store, database)[0].id;
    assert!(store.delete_database_view(table).unwrap_err().contains("last view"));
    store.add_database_view(database, "list", "List", "{}").unwrap();
    store.delete_database_view(table).unwrap();
    assert_eq!(names(&store, database), vec!["List"]);
    assert!(store.delete_database_view(table).is_err());
}

#[test]
fn a_locked_database_refuses_view_changes() {
    let store = new_store();
    let database = new_database(&store, "Books");
    let view = store.add_database_view(database, "list", "List", "{}").unwrap().id;
    store.set_locked(database, true).unwrap();
    let errors = [
        store.add_database_view(database, "list", "B", "{}").unwrap_err(),
        store.update_database_view(view, "B", "{}").unwrap_err(),
        store.move_database_view(view, 0).unwrap_err(),
        store.delete_database_view(view).unwrap_err(),
    ];
    assert!(errors.iter().all(|error| error == "This page is locked in Folio Note"), "{errors:?}");
}
