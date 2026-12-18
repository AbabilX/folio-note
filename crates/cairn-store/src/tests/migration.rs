use super::temp_dir;
use crate::Store;
use rusqlite::Connection;

const OLD_SCHEMA: &str = "
CREATE TABLE spaces (id INTEGER PRIMARY KEY, name TEXT NOT NULL, icon TEXT NOT NULL DEFAULT '', position INTEGER NOT NULL);
CREATE TABLE nodes (
    id INTEGER PRIMARY KEY, space_id INTEGER NOT NULL, parent_id INTEGER, kind TEXT NOT NULL,
    title TEXT NOT NULL, icon TEXT NOT NULL DEFAULT '', position INTEGER NOT NULL,
    attachment_id TEXT, content TEXT NOT NULL DEFAULT '', updated_at INTEGER NOT NULL
);
INSERT INTO spaces VALUES (1, 'Home', '🏠', 0);
INSERT INTO nodes (id, space_id, kind, title, position, updated_at) VALUES (1, 1, 'page', 'Old page', 0, 0);
";

#[test]
fn an_old_database_gains_the_new_columns() {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("cairn.db");
    Connection::open(&path).unwrap().execute_batch(OLD_SCHEMA).unwrap();
    let store = Store::open(&path).unwrap();
    let nodes = store.list_nodes(1).unwrap();
    assert_eq!(nodes[0].title, "Old page");
    assert!(!nodes[0].locked);
    assert_eq!(store.list_spaces().unwrap()[0].theme, "");
    assert_eq!(nodes[0].layout, "");
    store.save_page(1, "kept").unwrap();
    assert_eq!(store.list_versions(1).unwrap().len(), 1);
    store.set_favorite(1, true).unwrap();
    store.trash_node(1).unwrap();
    assert_eq!(store.list_trash(1).unwrap().len(), 1);
    drop(store);
    assert!(Store::open(&path).is_ok());
}
