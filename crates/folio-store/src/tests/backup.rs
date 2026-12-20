use super::{first_space, new_store, temp_dir};
use crate::Store;

fn saved_copy(store: &Store) -> std::path::PathBuf {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("copy.db");
    store.backup_to(&path).unwrap();
    path
}

#[test]
fn a_backup_copy_holds_the_notes() {
    let store = new_store();
    let space = first_space(&store);
    store.create_node(space, None, "page", "Kept", None).unwrap();
    let copy = saved_copy(&store);
    Store::check_backup_file(&copy).unwrap();
    let opened = Store::open(&copy).unwrap();
    assert_eq!(opened.list_nodes(space).unwrap()[0].title, "Kept");
}

#[test]
fn backing_up_over_an_existing_file_is_refused() {
    let store = new_store();
    let copy = saved_copy(&store);
    assert!(store.backup_to(&copy).is_err());
}

#[test]
fn a_file_that_is_not_a_database_is_refused() {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("fake.db");
    std::fs::write(&path, b"this is not sqlite at all, just some text").unwrap();
    assert!(Store::check_backup_file(&path).is_err());
}

#[test]
fn a_database_without_our_tables_is_refused() {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("other.db");
    let other = rusqlite::Connection::open(&path).unwrap();
    other.execute_batch("CREATE TABLE things (id INTEGER)").unwrap();
    drop(other);
    assert!(Store::check_backup_file(&path).is_err());
}

#[test]
fn restoring_replaces_what_the_store_holds() {
    let old = new_store();
    let space = first_space(&old);
    old.create_node(space, None, "page", "Old note", None).unwrap();
    let copy = saved_copy(&old);

    let mut current = new_store();
    let current_space = first_space(&current);
    current.create_node(current_space, None, "page", "Newer note", None).unwrap();
    current.restore_from(&copy).unwrap();

    let titles: Vec<String> = current.list_nodes(space).unwrap().into_iter().map(|node| node.title).collect();
    assert_eq!(titles, vec!["Old note"]);
}

#[test]
fn a_refused_restore_leaves_the_notes_alone() {
    let mut current = new_store();
    let space = first_space(&current);
    current.create_node(space, None, "page", "Safe", None).unwrap();
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("bad.db");
    std::fs::write(&path, b"not a database").unwrap();
    assert!(current.restore_from(&path).is_err());
    assert_eq!(current.list_nodes(space).unwrap()[0].title, "Safe");
}

fn copy_with_attachment(id: &str, ext: &str) -> std::path::PathBuf {
    let store = new_store();
    let copy = saved_copy(&store);
    let conn = rusqlite::Connection::open(&copy).unwrap();
    conn.execute(
        "INSERT INTO attachments (id, name, mime, size, kind, ext, created_at) VALUES (?1, 'x', 'text/plain', 1, 'other', ?2, 0)",
        [id, ext],
    )
    .unwrap();
    copy
}

#[test]
fn a_backup_with_a_path_in_an_attachment_id_is_refused() {
    let copy = copy_with_attachment("../../../evil", "txt");
    assert!(Store::check_backup_file(&copy).is_err());
}

#[test]
fn a_backup_with_a_path_in_an_attachment_extension_is_refused() {
    let copy = copy_with_attachment(&"a".repeat(64), "txt/../../x");
    assert!(Store::check_backup_file(&copy).is_err());
}

#[test]
fn a_backup_with_normal_attachments_is_accepted() {
    let copy = copy_with_attachment(&"a".repeat(64), "pdf");
    assert!(Store::check_backup_file(&copy).is_ok());
}
