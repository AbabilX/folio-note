use super::properties::{filled, new_page};
use super::{first_space, new_store, temp_dir};
use crate::{Moment, PageProperties, Store, now_millis};

fn stored_rows(store: &Store) -> i64 {
    let sql = "SELECT (SELECT COUNT(*) FROM page_properties) + (SELECT COUNT(*) FROM page_tags)";
    store.conn.query_row(sql, [], |row| row.get(0)).unwrap()
}

#[test]
fn a_duplicate_copies_properties_of_the_whole_subtree() {
    let store = new_store();
    let space = first_space(&store);
    let parent = new_page(&store, "P");
    let child = store.create_node(space, Some(parent), "page", "C", None).unwrap().id;
    let expected = filled(&store, parent);
    filled(&store, child);
    store.set_locked(parent, true).unwrap();
    let copy = store.duplicate_node(parent).unwrap().id;
    assert_eq!(store.page_properties(copy).unwrap(), expected);
    let child_copy = store.list_nodes(space).unwrap().into_iter().find(|node| node.parent_id == Some(copy)).unwrap();
    assert_eq!(store.page_properties(child_copy.id).unwrap(), expected);
}

#[test]
fn a_page_from_a_template_copies_properties() {
    let store = new_store();
    let template = new_page(&store, "T");
    let expected = filled(&store, template);
    store.set_template(template, true).unwrap();
    let moment = Moment::checked("2026-12-22", "09:00").unwrap();
    let copy = store.create_from_template(template, first_space(&store), None, None, &moment).unwrap();
    assert_eq!(store.page_properties(copy.id).unwrap(), expected);
}

#[test]
fn moving_to_another_space_keeps_properties() {
    let store = new_store();
    let id = new_page(&store, "P");
    let expected = filled(&store, id);
    let other = store.create_space("Work", "").unwrap().id;
    store.move_node_to_space(id, other, None, 0).unwrap();
    assert_eq!(store.page_properties(id).unwrap(), expected);
    assert_eq!(store.list_tags(Some(other)).unwrap().len(), 2);
}

#[test]
fn deleting_for_good_removes_the_rows() {
    let store = new_store();
    let deleted = new_page(&store, "A");
    filled(&store, deleted);
    store.delete_node(deleted).unwrap();
    assert_eq!(stored_rows(&store), 0);
    let purged = new_page(&store, "B");
    filled(&store, purged);
    store.trash_node(purged).unwrap();
    store.purge_trash(now_millis() + 1000).unwrap();
    assert_eq!(stored_rows(&store), 0);
    let other = store.create_space("Work", "").unwrap().id;
    let inside = store.create_node(other, None, "page", "C", None).unwrap().id;
    filled(&store, inside);
    store.delete_space(other).unwrap();
    assert_eq!(stored_rows(&store), 0);
}

#[test]
fn a_backup_and_restore_keeps_properties() {
    let old = new_store();
    let id = new_page(&old, "P");
    let expected = filled(&old, id);
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let copy = dir.join("copy.db");
    old.backup_to(&copy).unwrap();
    let mut current = new_store();
    current.restore_from(&copy).unwrap();
    assert_eq!(current.page_properties(id).unwrap(), expected);
    let _ = std::fs::remove_dir_all(dir);
}

#[test]
fn a_database_without_the_tables_opens_and_an_older_app_can_still_delete() {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("folio.db");
    let first = Store::open(&path).unwrap();
    let id = new_page(&first, "Kept");
    first.conn.execute_batch("DROP TABLE page_tags; DROP TABLE page_properties").unwrap();
    drop(first);
    let reopened = Store::open(&path).unwrap();
    assert_eq!(reopened.get_node(id).unwrap().title, "Kept");
    assert_eq!(reopened.page_properties(id).unwrap(), PageProperties::default());
    filled(&reopened, id);
    drop(reopened);
    let older = rusqlite::Connection::open(&path).unwrap();
    older.execute_batch("PRAGMA foreign_keys = ON").unwrap();
    older.execute("DELETE FROM nodes WHERE id = ?1", [id]).unwrap();
    let left: i64 = older.query_row("SELECT COUNT(*) FROM page_tags", [], |row| row.get(0)).unwrap();
    assert_eq!(left, 0);
    let _ = std::fs::remove_dir_all(dir);
}
