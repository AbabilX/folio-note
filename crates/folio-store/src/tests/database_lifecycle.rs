use super::databases::{add_field, add_row, count, new_database, value_of};
use super::{first_space, new_store, temp_dir};
use crate::{Store, now_millis};

const TABLES: [&str; 4] = ["databases", "database_fields", "database_values", "database_views"];

fn total(store: &Store) -> i64 {
    TABLES.iter().map(|table| count(store, table)).sum()
}

fn filled_database(store: &Store) -> (i64, i64, i64) {
    let database = new_database(store, "Books");
    let field = add_field(store, database, "Author", "text");
    let row = add_row(store, database, "A");
    store.set_row_value(row, field, Some("Tagore")).unwrap();
    (database, field, row)
}

#[test]
fn deleting_for_good_removes_every_part() {
    let store = new_store();
    let (database, _, row) = filled_database(&store);
    store.delete_node(row).unwrap();
    assert_eq!(count(&store, "database_values"), 0);
    store.delete_node(database).unwrap();
    assert_eq!(total(&store), 0);
    let (purged, _, _) = filled_database(&store);
    store.trash_node(purged).unwrap();
    store.purge_trash(now_millis() + 1000).unwrap();
    assert_eq!(total(&store), 0);
}

#[test]
fn deleting_a_database_clears_values_of_rows_that_moved_out() {
    let store = new_store();
    let (database, field, row) = filled_database(&store);
    store.move_node(row, None, 0).unwrap();
    store.delete_node(database).unwrap();
    assert_eq!(value_of(&store, row, field), None);
    assert_eq!(store.get_node(row).unwrap().title, "A");
}

#[test]
fn a_trashed_database_hides_and_comes_back_whole() {
    let store = new_store();
    let (database, field, row) = filled_database(&store);
    store.trash_node(database).unwrap();
    assert!(store.list_databases().unwrap().is_empty());
    assert!(store.get_database(database).is_err());
    store.restore_node(database).unwrap();
    assert_eq!(store.list_databases().unwrap(), vec![database]);
    let snapshot = store.get_database(database).unwrap();
    assert_eq!(snapshot.rows[0].node.id, row);
    assert_eq!(snapshot.rows[0].values[&field], "Tagore");
}

#[test]
fn a_trashed_row_comes_back_with_its_values() {
    let store = new_store();
    let (database, field, row) = filled_database(&store);
    store.trash_node(row).unwrap();
    assert!(store.get_database(database).unwrap().rows.is_empty());
    store.restore_node(row).unwrap();
    assert_eq!(store.get_database(database).unwrap().rows[0].values[&field], "Tagore");
}

#[test]
fn moving_to_another_space_keeps_everything() {
    let store = new_store();
    let (database, field, _) = filled_database(&store);
    let other = store.create_space("Work", "").unwrap().id;
    store.move_node_to_space(database, other, None, 0).unwrap();
    let snapshot = store.get_database(database).unwrap();
    assert_eq!((snapshot.node.space_id, snapshot.rows[0].node.space_id), (other, other));
    assert_eq!(snapshot.rows[0].values[&field], "Tagore");
}

#[test]
fn a_file_without_the_tables_opens_and_an_older_app_can_still_delete() {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("folio.db");
    let first = Store::open(&path).unwrap();
    let page = first.create_node(first_space(&first), None, "page", "Kept", None).unwrap().id;
    first
        .conn
        .execute_batch("DROP TABLE database_values; DROP TABLE database_views; DROP TABLE database_fields; DROP TABLE databases")
        .unwrap();
    drop(first);
    let reopened = Store::open(&path).unwrap();
    assert!(reopened.list_databases().unwrap().is_empty());
    reopened.make_database(page).unwrap();
    let field = add_field(&reopened, page, "Author", "text");
    let row = add_row(&reopened, page, "A");
    reopened.set_row_value(row, field, Some("x")).unwrap();
    drop(reopened);
    let again = Store::open(&path).unwrap();
    assert_eq!(again.get_database(page).unwrap().rows[0].values[&field], "x");
    drop(again);
    let older = rusqlite::Connection::open(&path).unwrap();
    older.execute_batch("PRAGMA foreign_keys = ON").unwrap();
    older.execute("DELETE FROM nodes WHERE id = ?1", [page]).unwrap();
    drop(older);
    assert_eq!(total(&Store::open(&path).unwrap()), 0);
    let _ = std::fs::remove_dir_all(dir);
}

#[test]
fn two_writers_keep_both_changes() {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("folio.db");
    let app = Store::open(&path).unwrap();
    let database = new_database(&app, "Books");
    let row = add_row(&app, database, "A");
    let fields: Vec<i64> = (0..4).map(|number| add_field(&app, database, &format!("F{number}"), "number")).collect();
    let writers: Vec<_> = fields
        .iter()
        .map(|field| {
            let (path, field) = (path.clone(), *field);
            std::thread::spawn(move || {
                let store = Store::open(&path).unwrap();
                (0..25).for_each(|value| store.set_row_value(row, field, Some(&value.to_string())).unwrap());
            })
        })
        .collect();
    writers.into_iter().for_each(|writer| writer.join().unwrap());
    let values = &app.get_database(database).unwrap().rows[0].values;
    assert_eq!(values.values().collect::<Vec<_>>(), vec!["24"; 4]);
    let _ = std::fs::remove_dir_all(dir);
}
