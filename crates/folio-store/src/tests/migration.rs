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
    let path = dir.join("folio.db");
    Connection::open(&path).unwrap().execute_batch(OLD_SCHEMA).unwrap();
    let store = Store::open(&path).unwrap();
    let nodes = store.list_nodes(1).unwrap();
    assert_eq!(nodes[0].title, "Old page");
    assert!(!nodes[0].locked);
    assert_eq!(store.list_spaces().unwrap()[0].theme, "");
    assert_eq!(nodes[0].layout, "");
    assert!(store.list_templates().unwrap().is_empty());
    store.set_template(1, true).unwrap();
    store.save_page(1, "kept").unwrap();
    assert_eq!(store.list_versions(1).unwrap().len(), 1);
    store.set_favorite(1, true).unwrap();
    store.trash_node(1).unwrap();
    assert_eq!(store.list_trash(1).unwrap().len(), 1);
    drop(store);
    assert!(Store::open(&path).is_ok());
}

#[test]
fn old_cairn_page_links_become_folio_links_once() {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("folio.db");
    drop(Store::open(&path).unwrap());
    let raw = Connection::open(&path).unwrap();
    raw.execute_batch(
        "PRAGMA user_version = 0;
         UPDATE nodes SET content = 'See [Plan](cairn://page/7) and [Plan](cairn://page/7)' WHERE id = (SELECT MIN(id) FROM nodes);
         INSERT INTO nodes (space_id, kind, title, position, content, updated_at) VALUES (1, 'page', 'Links', 9, 'Go [x](cairn://page/3), keep cairn:// alone', 0);
         INSERT INTO page_versions (page_id, title, content, source, created_at) VALUES (last_insert_rowid(), 'Links', 'Old [x](cairn://page/3)', 'you', 0);",
    )
    .unwrap();
    drop(raw);
    let store = Store::open(&path).unwrap();
    let raw = Connection::open(&path).unwrap();
    let contents: Vec<String> = raw.prepare("SELECT content FROM nodes ORDER BY id").unwrap().query_map([], |row| row.get(0)).unwrap().map(Result::unwrap).collect();
    assert!(contents.iter().any(|text| text == "Go [x](folio://page/3), keep cairn:// alone"));
    assert!(contents.iter().all(|text| !text.contains("cairn://page/")));
    let version: String = raw.query_row("SELECT content FROM page_versions", [], |row| row.get(0)).unwrap();
    assert_eq!(version, "Old [x](folio://page/3)");
    let user_version: i64 = raw.query_row("PRAGMA user_version", [], |row| row.get(0)).unwrap();
    assert_eq!(user_version, 1);
    drop(store);
    raw.execute("UPDATE page_versions SET content = 'typed cairn://page/1 later'", []).unwrap();
    drop(Store::open(&path).unwrap());
    let later: String = raw.query_row("SELECT content FROM page_versions", [], |row| row.get(0)).unwrap();
    assert_eq!(later, "typed cairn://page/1 later");
}
