use super::temp_dir;
use crate::Store;
use rusqlite::Connection;

#[test]
fn pages_written_before_the_index_existed_are_found() {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("folio.db");
    drop(Store::open(&path).unwrap());
    let raw = Connection::open(&path).unwrap();
    raw.execute_batch(
        "DROP TABLE pages_fts; DROP TABLE search_pending;
         DROP TRIGGER IF EXISTS search_after_insert; DROP TRIGGER IF EXISTS search_after_update; DROP TRIGGER IF EXISTS search_after_delete;
         INSERT INTO nodes (space_id, kind, title, position, content, updated_at)
         VALUES (1, 'page', 'Old', 9, '{\"type\":\"doc\",\"content\":[{\"type\":\"paragraph\",\"content\":[{\"type\":\"text\",\"text\":\"hidden treasure\"}]}]}', 0);
         INSERT INTO nodes (space_id, kind, title, position, content, updated_at) VALUES (1, 'page', 'Raw', 10, 'not json treasure map', 0);",
    )
    .unwrap();
    drop(raw);
    let store = Store::open(&path).unwrap();
    assert_eq!(store.search_text("treasure", None, 20, 0).unwrap().len(), 2);
    let raw = Connection::open(&path).unwrap();
    let indexed: i64 = raw.query_row("SELECT COUNT(*) FROM pages_fts", [], |row| row.get(0)).unwrap();
    let pages: i64 = raw.query_row("SELECT COUNT(*) FROM nodes WHERE kind = 'page'", [], |row| row.get(0)).unwrap();
    assert_eq!(indexed, pages);
    let waiting: i64 = raw.query_row("SELECT COUNT(*) FROM search_pending", [], |row| row.get(0)).unwrap();
    assert_eq!(waiting, 0);
}

#[test]
fn writes_from_another_connection_are_picked_up() {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("folio.db");
    let store = Store::open(&path).unwrap();
    let raw = Connection::open(&path).unwrap();
    raw.execute(
        "INSERT INTO nodes (space_id, kind, title, position, content, updated_at) VALUES (1, 'page', 'Side door', 3, '', 0)",
        [],
    )
    .unwrap();
    assert_eq!(store.search_text("side", None, 20, 0).unwrap().len(), 1);
}
