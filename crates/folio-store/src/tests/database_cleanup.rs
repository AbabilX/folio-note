use super::databases::{add_choice_field, add_field, add_row, count, new_database, option, value_of};
use super::{first_space, new_store, temp_dir};
use crate::Store;

fn restored(old: &Store, damage: &str) -> Store {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let copy = dir.join("copy.db");
    old.backup_to(&copy).unwrap();
    let planted = rusqlite::Connection::open(&copy).unwrap();
    planted.execute_batch(&format!("PRAGMA foreign_keys = OFF; {damage}")).unwrap();
    drop(planted);
    let mut current = new_store();
    current.restore_from(&copy).unwrap();
    let _ = std::fs::remove_dir_all(dir);
    current
}

#[test]
fn a_backup_and_restore_keeps_a_database() {
    let old = new_store();
    let database = new_database(&old, "Books");
    let labels = add_choice_field(&old, database, "Labels", "multi_select");
    let row = add_row(&old, database, "A");
    old.set_row_value(row, labels, Some("[3,1]")).unwrap();
    old.add_database_view(database, "board", "Board", r#"{"group":"status"}"#).unwrap();
    let expected = serde_json::to_value(old.get_database(database).unwrap()).unwrap();
    let current = restored(&old, "");
    assert_eq!(serde_json::to_value(current.get_database(database).unwrap()).unwrap(), expected);
}

#[test]
fn a_backup_made_before_databases_existed_restores() {
    let old = new_store();
    let page = old.create_node(first_space(&old), None, "page", "Kept", None).unwrap().id;
    let current = restored(&old, "DROP TABLE database_values; DROP TABLE database_views; DROP TABLE database_fields; DROP TABLE databases;");
    assert!(current.list_databases().unwrap().is_empty());
    current.make_database(page).unwrap();
    assert_eq!(current.get_database(page).unwrap().views.len(), 1);
}

#[test]
fn a_restore_drops_damaged_fields_and_keeps_good_options() {
    let old = new_store();
    let database = new_database(&old, "Books");
    let priority = add_choice_field(&old, database, "Priority", "select");
    let (bad_kind, bad_name, bad_options) = (add_field(&old, database, "K", "text"), add_field(&old, database, "N", "text"), add_choice_field(&old, database, "O", "select"));
    let row = add_row(&old, database, "A");
    old.set_row_value(row, priority, Some("1")).unwrap();
    old.set_row_value(row, bad_kind, Some("x")).unwrap();
    old.set_row_value(row, bad_options, Some("1")).unwrap();
    let options = r#"[{"id":1,"name":"High","color":"red"},{"id":1,"name":"Twin","color":"red"},{"id":"x"},5,{"id":4,"name":"Evil","color":"url(x)"}]"#;
    let current = restored(
        &old,
        &format!(
            "UPDATE database_fields SET options = '{options}' WHERE id = {priority};
             UPDATE database_fields SET kind = 'formula' WHERE id = {bad_kind};
             UPDATE database_fields SET name = 'a' || char(8238) WHERE id = {bad_name};
             UPDATE database_fields SET options = X'00FF', position = 'last' WHERE id = {bad_options};
             INSERT INTO database_fields (database_id, name, kind, position) VALUES ({database}, 'pRIORITY', 'text', 9), (9999, 'Lost', 'text', 0), ('abc', 'Lost', 'text', 0), ({database}, X'00FF', 'text', 1);"
        ),
    );
    let fields = current.get_database(database).unwrap().fields;
    assert_eq!(fields.iter().map(|field| field.id).collect::<Vec<_>>(), vec![priority, bad_options]);
    assert_eq!(fields[0].options, vec![option(1, "High")]);
    assert!(fields[1].options.is_empty());
    assert_eq!(count(&current, "database_fields"), 2);
    assert_eq!(count(&current, "database_values"), 1);
    assert_eq!(value_of(&current, row, priority).as_deref(), Some("1"));
}

#[test]
fn a_restore_drops_damaged_values() {
    let old = new_store();
    let database = new_database(&old, "Books");
    let number = add_field(&old, database, "Number", "number");
    let text = add_field(&old, database, "Text", "text");
    let labels = add_choice_field(&old, database, "Labels", "multi_select");
    let (first, second) = (add_row(&old, database, "A"), add_row(&old, database, "B"));
    let folder = old.create_node(first_space(&old), None, "folder", "F", None).unwrap().id;
    let current = restored(
        &old,
        &format!(
            "INSERT INTO database_values VALUES ({first}, {number}, '1e999'), ({second}, {number}, '007'),
             ({first}, {text}, X'00FF'), ({second}, {text}, 'fine'), ({first}, {labels}, '[1,99,2]'), ({second}, {labels}, 'null'),
             ({folder}, {text}, 'x'), (9999, {text}, 'x'), ({first}, 9999, 'x'), ('abc', {text}, 'x');"
        ),
    );
    assert_eq!(count(&current, "database_values"), 3);
    assert_eq!(value_of(&current, second, number).as_deref(), Some("7"));
    assert_eq!(value_of(&current, second, text).as_deref(), Some("fine"));
    assert_eq!(value_of(&current, first, labels).as_deref(), Some("[1,2]"));
}

#[test]
fn a_restore_drops_damaged_views_but_leaves_one() {
    let old = new_store();
    let (first, second) = (new_database(&old, "Books"), new_database(&old, "Films"));
    let folder = old.create_node(first_space(&old), None, "folder", "F", None).unwrap().id;
    let current = restored(
        &old,
        &format!(
            "UPDATE database_views SET config = '[1]' WHERE database_id = {first};
             UPDATE database_views SET position = 'x' WHERE database_id = {second};
             INSERT INTO database_views (database_id, name, kind, config, position) VALUES
             ({second}, 'Bad kind', 'timeline', '{{}}', 1), ({second}, '', 'table', '{{}}', 2), ({second}, 'Good', 'list', '{{\"wrap\":true}}', 3), (9999, 'Lost', 'list', '{{}}', 0);
             INSERT INTO databases VALUES ({folder}), (9999);"
        ),
    );
    assert_eq!(current.list_databases().unwrap(), vec![first, second]);
    let views = current.get_database(first).unwrap().views;
    assert_eq!((views.len(), views[0].name.as_str(), views[0].config.as_str()), (1, "Table", "{}"));
    let names: Vec<String> = current.get_database(second).unwrap().views.into_iter().map(|view| view.name).collect();
    assert_eq!(names, vec!["Good", "Table"]);
    assert_eq!((count(&current, "databases"), count(&current, "database_views")), (2, 3));
}

#[test]
fn a_restore_keeps_the_limits() {
    let old = new_store();
    let database = new_database(&old, "Books");
    let current = restored(
        &old,
        &format!(
            "WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 80)
             INSERT INTO database_fields (database_id, name, kind, position) SELECT {database}, 'F' || i, 'text', i FROM n;
             WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 80)
             INSERT INTO database_views (database_id, name, kind, position) SELECT {database}, 'V' || i, 'list', i FROM n;"
        ),
    );
    let snapshot = current.get_database(database).unwrap();
    assert_eq!((snapshot.fields.len(), snapshot.views.len()), (50, 30));
    assert_eq!((snapshot.fields[49].name.as_str(), snapshot.fields[49].position), ("F50", 49));
}
