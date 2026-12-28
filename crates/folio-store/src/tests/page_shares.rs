use super::{first_space, new_store, temp_dir};
use crate::{PageShare, Store};
use rusqlite::Connection;

const NOW: i64 = 1_800_000_000_000;

fn share(code: &str) -> PageShare {
    PageShare { code: code.to_string(), version: 1, days: 7, updated_at: NOW, expires_at: NOW + 1000, owner: "nila".to_string() }
}

fn page(store: &Store) -> i64 {
    store.create_node(first_space(store), None, "page", "Trip", None).unwrap().id
}

#[test]
fn a_link_is_remembered_changed_and_forgotten() {
    let store = new_store();
    let id = page(&store);
    assert_eq!(store.page_share(id, NOW).unwrap(), None);
    store.save_page_share(id, &share("abcdefghjk")).unwrap();
    assert_eq!(store.page_share(id, NOW).unwrap(), Some(share("abcdefghjk")));
    let newer = PageShare { version: 2, days: 15, ..share("abcdefghjk") };
    store.save_page_share(id, &newer).unwrap();
    assert_eq!(store.page_share(id, NOW).unwrap(), Some(newer));
    store.forget_page_share(id).unwrap();
    assert_eq!(store.page_share(id, NOW).unwrap(), None);
}

#[test]
fn an_expired_link_is_deleted_at_that_moment() {
    let store = new_store();
    let id = page(&store);
    store.save_page_share(id, &share("abcdefghjk")).unwrap();
    assert!(store.page_share(id, NOW + 999).unwrap().is_some());
    assert_eq!(store.page_share(id, NOW + 1000).unwrap(), None);
    assert_eq!(store.page_share(id, NOW).unwrap(), None, "the row stayed in the database");
}

#[test]
fn a_copy_of_the_page_has_no_link_and_a_deleted_page_leaves_none() {
    let store = new_store();
    let id = page(&store);
    store.save_page_share(id, &share("abcdefghjk")).unwrap();
    let copy = store.duplicate_node(id).unwrap();
    assert_eq!(store.page_share(copy.id, NOW).unwrap(), None);
    store.delete_node(id).unwrap();
    let left: i64 = store.conn.query_row("SELECT COUNT(*) FROM page_shares", [], |row| row.get(0)).unwrap();
    assert_eq!(left, 0);
}

#[test]
fn a_trashed_page_cannot_get_a_link() {
    let store = new_store();
    let id = page(&store);
    store.trash_node(id).unwrap();
    assert!(store.save_page_share(id, &share("abcdefghjk")).is_err());
}

#[test]
fn an_older_database_gains_the_table() {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("folio.db");
    let id = page(&Store::open(&path).unwrap());
    Connection::open(&path).unwrap().execute_batch("DROP TABLE page_shares").unwrap();
    let store = Store::open(&path).unwrap();
    store.save_page_share(id, &share("abcdefghjk")).unwrap();
    assert!(store.page_share(id, NOW).unwrap().is_some());
}
