use super::databases::{add_choice_field, add_field, add_row, make_old, new_database, option, value_of, was_edited};
use super::new_store;
use crate::Store;

fn names(store: &Store, database_id: i64) -> Vec<String> {
    store.get_database(database_id).unwrap().fields.into_iter().map(|field| field.name).collect()
}

#[test]
fn fields_are_added_in_order_and_read_back() {
    let store = new_store();
    let database = new_database(&store, "Books");
    make_old(&store, database);
    let first = store.add_database_field(database, " লেখক ", "text").unwrap();
    assert_eq!((first.database_id, first.name.as_str(), first.kind.as_str(), first.position), (database, "লেখক", "text", 0));
    assert!(first.options.is_empty());
    assert!(was_edited(&store, database));
    let second = store.add_database_field(database, "Pages", "number").unwrap();
    assert_eq!(second.position, 1);
    assert_eq!(store.get_database(database).unwrap().fields, vec![first, second]);
}

#[test]
fn field_names_are_unique_without_letter_case_in_one_database() {
    let store = new_store();
    let database = new_database(&store, "Books");
    let author = add_field(&store, database, "Author", "text");
    let pages = add_field(&store, database, "Pages", "number");
    assert!(store.add_database_field(database, " aUTHOR ", "url").is_err());
    assert!(store.update_database_field(pages, "AUTHOR", &[]).is_err());
    assert_eq!(store.update_database_field(author, "AUTHOR", &[]).unwrap().name, "AUTHOR");
    let other = new_database(&store, "Films");
    assert!(store.add_database_field(other, "Author", "text").is_ok());
}

#[test]
fn a_database_has_at_most_fifty_fields() {
    let store = new_store();
    let database = new_database(&store, "Books");
    for number in 0..50 {
        add_field(&store, database, &format!("Field {number}"), "text");
    }
    assert!(store.add_database_field(database, "One more", "text").unwrap_err().contains("50"));
}

#[test]
fn a_bad_field_changes_nothing() {
    let store = new_store();
    let database = new_database(&store, "Books");
    let field = add_choice_field(&store, database, "Priority", "select");
    let before = store.get_database(database).unwrap().fields;
    make_old(&store, database);
    assert!(store.add_database_field(database, "Total", "formula").is_err());
    assert!(store.add_database_field(database, "\u{202e}", "text").is_err());
    assert!(store.update_database_field(field, "Priority", &[option(1, "A"), option(1, "B")]).is_err());
    assert!(store.update_database_field(9999, "X", &[]).is_err());
    assert_eq!(store.get_database(database).unwrap().fields, before);
    assert!(!was_edited(&store, database));
}

#[test]
fn removing_an_option_removes_it_from_every_row() {
    let store = new_store();
    let database = new_database(&store, "Tasks");
    let priority = add_choice_field(&store, database, "Priority", "select");
    let labels = add_choice_field(&store, database, "Labels", "multi_select");
    let (first, second, away) = (add_row(&store, database, "A"), add_row(&store, database, "B"), add_row(&store, database, "C"));
    for row in [first, away] {
        store.set_row_value(row, priority, Some("1")).unwrap();
        store.set_row_value(row, labels, Some("[3,1,2]")).unwrap();
    }
    store.set_row_value(second, priority, Some("2")).unwrap();
    store.set_row_value(second, labels, Some("[1]")).unwrap();
    store.set_locked(first, true).unwrap();
    store.move_node(away, None, 0).unwrap();
    let left = [option(2, "Low"), option(3, "Middle")];
    store.update_database_field(priority, "Priority", &left).unwrap();
    store.update_database_field(labels, "Labels", &left).unwrap();
    for row in [first, away] {
        assert_eq!(value_of(&store, row, priority), None);
        assert_eq!(value_of(&store, row, labels).as_deref(), Some("[3,2]"));
    }
    assert_eq!(value_of(&store, second, priority).as_deref(), Some("2"));
    assert_eq!(value_of(&store, second, labels), None);
}

#[test]
fn fields_move_and_the_index_is_kept_in_range() {
    let store = new_store();
    let database = new_database(&store, "Books");
    let ids: Vec<i64> = ["A", "B", "C"].iter().map(|name| add_field(&store, database, name, "text")).collect();
    store.move_database_field(ids[2], 0).unwrap();
    assert_eq!(names(&store, database), vec!["C", "A", "B"]);
    store.move_database_field(ids[2], 1).unwrap();
    assert_eq!(names(&store, database), vec!["A", "C", "B"]);
    store.move_database_field(ids[0], i64::MAX).unwrap();
    assert_eq!(names(&store, database), vec!["C", "B", "A"]);
    store.move_database_field(ids[0], -5).unwrap();
    assert_eq!(names(&store, database), vec!["A", "C", "B"]);
    make_old(&store, database);
    store.move_database_field(ids[0], 0).unwrap();
    assert!(!was_edited(&store, database));
}

#[test]
fn deleting_a_field_removes_its_values_and_never_reuses_the_id() {
    let store = new_store();
    let database = new_database(&store, "Books");
    let row = add_row(&store, database, "A");
    let kept = add_field(&store, database, "Kept", "text");
    let gone = add_field(&store, database, "Gone", "text");
    store.set_row_value(row, kept, Some("k")).unwrap();
    store.set_row_value(row, gone, Some("g")).unwrap();
    store.delete_database_field(gone).unwrap();
    assert_eq!(value_of(&store, row, gone), None);
    assert_eq!(value_of(&store, row, kept).as_deref(), Some("k"));
    assert!(store.delete_database_field(gone).is_err());
    assert!(add_field(&store, database, "New", "number") > gone);
}

#[test]
fn a_locked_or_trashed_database_refuses_field_changes() {
    let store = new_store();
    let database = new_database(&store, "Books");
    let field = add_field(&store, database, "A", "text");
    let refused = |word: &str| {
        let errors = [
            store.add_database_field(database, "B", "text").unwrap_err(),
            store.update_database_field(field, "B", &[]).unwrap_err(),
            store.move_database_field(field, 0).unwrap_err(),
            store.delete_database_field(field).unwrap_err(),
        ];
        assert!(errors.iter().all(|error| error.contains(word)), "{errors:?}");
    };
    store.set_locked(database, true).unwrap();
    refused("This page is locked in Folio Note");
    store.set_locked(database, false).unwrap();
    store.trash_node(database).unwrap();
    refused("not found");
}
