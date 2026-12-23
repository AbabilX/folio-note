use super::databases::{add_choice_field, add_field, add_row, new_database, value_of};
use super::{first_space, new_store};
use crate::{DatabaseSnapshot, Moment, Store};
use serde_json::{Value, json};

fn field_id(snapshot: &DatabaseSnapshot, name: &str) -> i64 {
    snapshot.fields.iter().find(|field| field.name == name).unwrap().id
}

fn copied_child(store: &Store, parent: i64, title: &str) -> i64 {
    let space = first_space(store);
    store.list_nodes(space).unwrap().into_iter().find(|node| node.parent_id == Some(parent) && node.title == title).unwrap().id
}

#[test]
fn a_duplicated_row_keeps_its_values_in_the_same_fields() {
    let store = new_store();
    let database = new_database(&store, "Books");
    let author = add_field(&store, database, "Author", "text");
    let labels = add_choice_field(&store, database, "Labels", "multi_select");
    let row = add_row(&store, database, "A");
    store.set_row_value(row, author, Some("Tagore")).unwrap();
    store.set_row_value(row, labels, Some("[2,1]")).unwrap();
    store.set_locked(row, true).unwrap();
    let copy = store.duplicate_node(row).unwrap().id;
    let snapshot = store.get_database(database).unwrap();
    assert_eq!(snapshot.rows.iter().map(|found| found.node.id).collect::<Vec<_>>(), vec![row, copy]);
    assert_eq!(snapshot.rows[1].values, snapshot.rows[0].values);
    store.set_row_value(copy, author, Some("Nazrul")).unwrap();
    assert_eq!(value_of(&store, row, author).as_deref(), Some("Tagore"));
}

#[test]
fn a_duplicated_database_gets_its_own_fields_views_and_values() {
    let store = new_store();
    let database = new_database(&store, "Books");
    let author = add_field(&store, database, "Author", "text");
    let priority = add_choice_field(&store, database, "Priority", "select");
    store.move_database_field(priority, 0).unwrap();
    let row = add_row(&store, database, "A");
    store.set_row_value(row, author, Some("Tagore")).unwrap();
    store.set_row_value(row, priority, Some("2")).unwrap();
    store.add_database_view(database, "board", "Board", "{}").unwrap();
    let before = store.get_database(database).unwrap();
    let copy = store.duplicate_node(database).unwrap().id;
    let copied = store.get_database(copy).unwrap();
    assert_eq!(copied.fields.iter().map(|field| field.name.as_str()).collect::<Vec<_>>(), vec!["Priority", "Author"]);
    assert_eq!(copied.fields[0].options, before.fields[0].options);
    assert_eq!(copied.views.iter().map(|view| view.name.as_str()).collect::<Vec<_>>(), vec!["Table", "Board"]);
    assert!(copied.fields.iter().all(|field| field.database_id == copy && field.id != author && field.id != priority));
    let values = &copied.rows[0].values;
    assert_eq!(values.len(), 2);
    assert_eq!(values[&field_id(&copied, "Author")], "Tagore");
    assert_eq!(values[&field_id(&copied, "Priority")], "2");
    store.delete_node(database).unwrap();
    assert_eq!(store.get_database(copy).unwrap().rows[0].values.len(), 2);
}

#[test]
fn view_configs_point_at_the_new_fields() {
    let store = new_store();
    let database = new_database(&store, "Books");
    let ids: Vec<i64> = (0..12).map(|number| add_field(&store, database, &format!("F{number}"), "text")).collect();
    let (one, twelve) = (format!("f:{}", ids[0]), format!("f:{}", ids[11]));
    let config = json!({
        "group": one,
        "order": ["title", twelve, one, "f:99999", "f:01", "xf:1"],
        "filters": [{ "id": 1, "field": twelve, "op": "contains", "value": format!("see {one} \" \u{7}") }],
        "widths": { one.clone(): 200, "title": 1.5 },
        "wrap": true,
        "nothing": null,
    });
    let view = store.get_database(database).unwrap().views[0].id;
    store.update_database_view(view, "Table", &config.to_string()).unwrap();
    let copy = store.duplicate_node(database).unwrap().id;
    let copied = store.get_database(copy).unwrap();
    let (new_one, new_twelve) = (format!("f:{}", field_id(&copied, "F0")), format!("f:{}", field_id(&copied, "F11")));
    let expected = json!({
        "group": new_one,
        "order": ["title", new_twelve, new_one, "f:99999", "f:01", "xf:1"],
        "filters": [{ "id": 1, "field": new_twelve, "op": "contains", "value": format!("see {one} \" \u{7}") }],
        "widths": { new_one.clone(): 200, "title": 1.5 },
        "wrap": true,
        "nothing": null,
    });
    assert_eq!(serde_json::from_str::<Value>(&copied.views[0].config).unwrap(), expected);
    let original = &store.get_database(database).unwrap().views[0].config;
    assert_eq!(serde_json::from_str::<Value>(original).unwrap(), config);
}

#[test]
fn a_folder_with_two_databases_is_copied_with_values_from_both() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "Library", None).unwrap().id;
    let books = store.create_database(space, Some(folder), "Books").unwrap().id;
    let films = store.create_database(space, Some(folder), "Films").unwrap().id;
    let outside = new_database(&store, "Outside");
    let author = add_field(&store, books, "Author", "text");
    let director = add_field(&store, films, "Director", "text");
    let place = add_field(&store, outside, "Place", "text");
    let row = add_row(&store, outside, "Pather Panchali");
    store.set_row_value(row, place, Some("Nischindipur")).unwrap();
    store.move_node(row, Some(films), 0).unwrap();
    store.set_row_value(row, director, Some("Ray")).unwrap();
    store.move_node(row, Some(books), 0).unwrap();
    store.set_row_value(row, author, Some("Bibhutibhushan")).unwrap();
    let copy = store.duplicate_node(folder).unwrap().id;
    let (new_books, new_films) = (copied_child(&store, copy, "Books"), copied_child(&store, copy, "Films"));
    let new_row = copied_child(&store, new_books, "Pather Panchali");
    let book_values = store.get_database(new_books).unwrap().rows[0].values.clone();
    assert_eq!(book_values.values().collect::<Vec<_>>(), vec!["Bibhutibhushan"]);
    store.move_node(new_row, Some(new_films), 0).unwrap();
    let film_values = store.get_database(new_films).unwrap().rows[0].values.clone();
    assert_eq!(film_values.values().collect::<Vec<_>>(), vec!["Ray"]);
    assert_eq!(value_of(&store, new_row, place).as_deref(), Some("Nischindipur"));
}

#[test]
fn a_database_made_from_a_template_is_a_full_copy() {
    let store = new_store();
    let database = new_database(&store, "Sprint {{date}}");
    let field = add_field(&store, database, "Owner", "text");
    let row = add_row(&store, database, "First task");
    store.set_row_value(row, field, Some("Murad")).unwrap();
    store.set_template(database, true).unwrap();
    let moment = Moment::checked("2026-12-24", "09:00").unwrap();
    let made = store.create_from_template(database, first_space(&store), None, None, &moment).unwrap();
    let copied = store.get_database(made.id).unwrap();
    assert_eq!(copied.node.title, "Sprint 2026-12-24");
    assert_eq!(copied.rows[0].values[&field_id(&copied, "Owner")], "Murad");
    assert_ne!(field_id(&copied, "Owner"), field);
    assert_eq!(store.list_databases().unwrap(), vec![database, made.id]);
}

#[test]
fn trashed_rows_are_not_copied() {
    let store = new_store();
    let database = new_database(&store, "Books");
    let field = add_field(&store, database, "Author", "text");
    let row = add_row(&store, database, "Gone");
    store.set_row_value(row, field, Some("x")).unwrap();
    store.trash_node(row).unwrap();
    let copy = store.duplicate_node(database).unwrap().id;
    let copied = store.get_database(copy).unwrap();
    assert_eq!((copied.fields.len(), copied.rows.len()), (1, 0));
}
