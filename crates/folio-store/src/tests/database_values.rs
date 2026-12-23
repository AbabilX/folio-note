use super::databases::{add_choice_field, add_field, add_row, make_old, new_database, value_of, was_edited};
use super::{first_space, new_store};

#[test]
fn a_value_is_saved_changed_and_cleared() {
    let store = new_store();
    let database = new_database(&store, "Books");
    let row = add_row(&store, database, "A");
    let field = add_field(&store, database, "Author", "text");
    make_old(&store, row);
    make_old(&store, database);
    store.set_row_value(row, field, Some("বিভূতিভূষণ")).unwrap();
    assert!(was_edited(&store, row));
    assert!(!was_edited(&store, database));
    assert_eq!(value_of(&store, row, field).as_deref(), Some("বিভূতিভূষণ"));
    store.set_row_value(row, field, Some("Tagore")).unwrap();
    assert_eq!(value_of(&store, row, field).as_deref(), Some("Tagore"));
    for cleared in [None, Some("")] {
        store.set_row_value(row, field, Some("x")).unwrap();
        store.set_row_value(row, field, cleared).unwrap();
        assert_eq!(value_of(&store, row, field), None);
    }
}

#[test]
fn the_same_value_does_not_count_as_an_edit() {
    let store = new_store();
    let database = new_database(&store, "Books");
    let row = add_row(&store, database, "A");
    let field = add_field(&store, database, "Pages", "number");
    store.set_row_value(row, field, Some("12.5")).unwrap();
    make_old(&store, row);
    store.set_row_value(row, field, Some("12.50")).unwrap();
    assert!(!was_edited(&store, row));
}

#[test]
fn a_bad_value_changes_nothing() {
    let store = new_store();
    let database = new_database(&store, "Books");
    let row = add_row(&store, database, "A");
    let number = add_field(&store, database, "Pages", "number");
    let choice = add_choice_field(&store, database, "Priority", "select");
    store.set_row_value(row, number, Some("5")).unwrap();
    make_old(&store, row);
    assert!(store.set_row_value(row, number, Some("1e999")).is_err());
    assert!(store.set_row_value(row, choice, Some("99")).is_err());
    assert_eq!(value_of(&store, row, number).as_deref(), Some("5"));
    assert!(!was_edited(&store, row));
}

#[test]
fn a_field_of_another_database_is_refused() {
    let store = new_store();
    let books = new_database(&store, "Books");
    let films = new_database(&store, "Films");
    let row = add_row(&store, books, "A");
    let film_field = add_field(&store, films, "Director", "text");
    assert!(store.set_row_value(row, film_field, Some("x")).unwrap_err().contains("another database"));
    assert!(store.set_row_value(films, film_field, Some("x")).is_err());
    assert!(store.set_row_value(row, 9999, Some("x")).is_err());
    let grandchild = store.create_node(first_space(&store), Some(row), "page", "Deep", None).unwrap().id;
    let own_field = add_field(&store, books, "Author", "text");
    assert!(store.set_row_value(grandchild, own_field, Some("x")).is_err());
}

#[test]
fn only_live_unlocked_pages_take_a_value() {
    let store = new_store();
    let database = new_database(&store, "Books");
    let field = add_field(&store, database, "Author", "text");
    let row = add_row(&store, database, "A");
    let folder = store.create_node(first_space(&store), Some(database), "folder", "F", None).unwrap().id;
    assert!(store.set_row_value(folder, field, Some("x")).is_err());
    store.set_locked(row, true).unwrap();
    assert_eq!(store.set_row_value(row, field, Some("x")).unwrap_err(), "This page is locked in Folio Note");
    store.set_locked(row, false).unwrap();
    store.trash_node(row).unwrap();
    assert!(store.set_row_value(row, field, Some("x")).is_err());
}

#[test]
fn a_locked_database_still_takes_values_in_its_rows() {
    let store = new_store();
    let database = new_database(&store, "Books");
    let field = add_field(&store, database, "Author", "text");
    let row = add_row(&store, database, "A");
    store.set_locked(database, true).unwrap();
    store.set_row_value(row, field, Some("x")).unwrap();
    assert_eq!(value_of(&store, row, field).as_deref(), Some("x"));
}

#[test]
fn a_row_page_knows_its_fields_and_values() {
    let store = new_store();
    let database = new_database(&store, "Books");
    let row = add_row(&store, database, "A");
    let author = add_field(&store, database, "Author", "text");
    add_field(&store, database, "Pages", "number");
    store.set_row_value(row, author, Some("Tagore")).unwrap();
    let found = store.get_row_fields(row).unwrap().unwrap();
    assert_eq!(found.database.id, database);
    assert_eq!(found.fields.iter().map(|field| field.name.as_str()).collect::<Vec<_>>(), vec!["Author", "Pages"]);
    assert_eq!(found.values.into_iter().collect::<Vec<_>>(), vec![(author, "Tagore".to_string())]);
    assert!(store.get_row_fields(database).unwrap().is_none());
    let grandchild = store.create_node(first_space(&store), Some(row), "page", "Deep", None).unwrap().id;
    assert!(store.get_row_fields(grandchild).unwrap().is_none());
    let folder = store.create_node(first_space(&store), Some(database), "folder", "F", None).unwrap().id;
    assert!(store.get_row_fields(folder).unwrap().is_none());
    assert!(store.get_row_fields(9999).is_err());
}

#[test]
fn values_come_back_when_a_row_returns() {
    let store = new_store();
    let books = new_database(&store, "Books");
    let films = new_database(&store, "Films");
    let author = add_field(&store, books, "Author", "text");
    let director = add_field(&store, films, "Director", "text");
    let row = add_row(&store, books, "Pather Panchali");
    store.set_row_value(row, author, Some("Bibhutibhushan")).unwrap();
    store.move_node(row, Some(films), 0).unwrap();
    assert!(store.get_database(books).unwrap().rows.is_empty());
    assert!(store.get_database(films).unwrap().rows[0].values.is_empty());
    store.set_row_value(row, director, Some("Satyajit Ray")).unwrap();
    store.move_node(row, Some(books), 0).unwrap();
    let values = &store.get_database(books).unwrap().rows[0].values;
    assert_eq!(values.iter().map(|(id, value)| (*id, value.as_str())).collect::<Vec<_>>(), vec![(author, "Bibhutibhushan")]);
}
