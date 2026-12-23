use super::databases::{add_field, add_row, new_database};
use super::properties::filled;
use super::{first_space, new_store};
use crate::Store;

const IMAGE: &str = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";

fn row_with_body(body: &str) -> (Store, i64) {
    let store = new_store();
    let database = new_database(&store, "Books");
    let row = add_row(&store, database, "A");
    store.save_page(row, body).unwrap();
    (store, database)
}

fn preview_and_image(body: &str) -> (String, Option<String>) {
    let (store, database) = row_with_body(body);
    let row = store.get_database(database).unwrap().rows.remove(0);
    (row.preview, row.image)
}

#[test]
fn rows_are_the_live_child_pages_in_tree_order() {
    let store = new_store();
    let space = first_space(&store);
    let database = new_database(&store, "Books");
    let first = add_row(&store, database, "First");
    let second = add_row(&store, database, "Second");
    let gone = add_row(&store, database, "Gone");
    store.create_node(space, Some(database), "folder", "Folder", None).unwrap();
    store.create_node(space, Some(first), "page", "Deep", None).unwrap();
    store.trash_node(gone).unwrap();
    store.move_node(second, Some(database), 0).unwrap();
    let ids: Vec<i64> = store.get_database(database).unwrap().rows.iter().map(|row| row.node.id).collect();
    assert_eq!(ids, vec![second, first]);
}

#[test]
fn a_row_carries_its_properties_and_values() {
    let store = new_store();
    let database = new_database(&store, "Books");
    let field = add_field(&store, database, "Author", "text");
    let (full, empty) = (add_row(&store, database, "A"), add_row(&store, database, "B"));
    let expected = filled(&store, full);
    store.set_row_value(full, field, Some("Tagore")).unwrap();
    let rows = store.get_database(database).unwrap().rows;
    assert_eq!(rows[0].properties, expected);
    assert_eq!(rows[0].values.get(&field).map(String::as_str), Some("Tagore"));
    assert_eq!(rows[1].node.id, empty);
    assert_eq!(rows[1].properties, Default::default());
    assert!(rows[1].values.is_empty());
}

#[test]
fn the_json_has_the_names_the_app_reads() {
    let store = new_store();
    let database = new_database(&store, "Books");
    let field = add_field(&store, database, "Author", "text");
    let row = add_row(&store, database, "A");
    filled(&store, row);
    store.set_row_value(row, field, Some("Tagore")).unwrap();
    let json = serde_json::to_value(store.get_database(database).unwrap()).unwrap();
    let keys = |value: &serde_json::Value| {
        let mut keys: Vec<String> = value.as_object().unwrap().keys().cloned().collect();
        keys.sort();
        keys.join(" ")
    };
    assert_eq!(keys(&json), "fields node rows views");
    assert_eq!(keys(&json["fields"][0]), "database_id id kind name options position");
    assert_eq!(keys(&json["views"][0]), "config database_id id kind name position");
    assert_eq!(keys(&json["rows"][0]), "date image node preview status tags url values");
    assert_eq!(json["rows"][0]["values"][field.to_string()], "Tagore");
    assert_eq!(json["rows"][0]["tags"][1], "বাংলা");
    let fields = serde_json::to_value(store.get_row_fields(row).unwrap()).unwrap();
    assert_eq!(keys(&fields), "database fields values");
}

#[test]
fn the_preview_is_the_first_140_characters_of_the_text() {
    let long = "অ".repeat(200);
    let body = format!(
        r#"{{"type":"doc","content":[{{"type":"heading","content":[{{"type":"text","text":"Head"}}]}},{{"type":"paragraph"}},{{"type":"paragraph","content":[{{"type":"text","text":"{long}"}}]}}]}}"#
    );
    assert_eq!(preview_and_image(&body), (format!("Head {}", "অ".repeat(135)), None));
    assert_eq!(preview_and_image(""), (String::new(), None));
    assert_eq!(preview_and_image("plain   old\ntext"), ("plain old text".to_string(), None));
}

#[test]
fn the_image_is_the_first_image_block_at_any_depth() {
    let pdf = r#"{"type":"attachment","attrs":{"id":"p","kind":"pdf","name":"a.pdf"}}"#;
    let image = format!(r#"{{"type":"attachment","attrs":{{"id":"{IMAGE}","kind":"image","name":"cat.png"}}}}"#);
    let second = r#"{"type":"attachment","attrs":{"id":"other","kind":"image","name":"dog.png"}}"#;
    let quote = format!(r#"{{"type":"blockquote","content":[{image}]}}"#);
    let body = format!(r#"{{"type":"doc","content":[{pdf},{quote},{second}]}}"#);
    let (_, found) = preview_and_image(&body);
    assert_eq!(found.as_deref(), Some(IMAGE));
    assert_eq!(preview_and_image(&format!(r#"{{"type":"doc","content":[{image}]}}"#)).0, "");
    let broken = r#"{"type":"doc","content":[{"type":"attachment","attrs":{"kind":"image","id":5}},{"type":"attachment"}]}"#;
    assert_eq!(preview_and_image(broken), (String::new(), None));
}

#[test]
fn one_damaged_page_body_does_not_hide_the_database() {
    let (store, database) = row_with_body("");
    store.conn.execute("UPDATE nodes SET content = X'00FF' WHERE parent_id = ?1", [database]).unwrap();
    let rows = store.get_database(database).unwrap().rows;
    assert_eq!((rows.len(), rows[0].preview.as_str()), (1, ""));
}
