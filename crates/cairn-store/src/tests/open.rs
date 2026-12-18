use super::temp_dir;
use crate::Store;
use std::time::Duration;

#[test]
fn two_waiting_stores_share_one_file() {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("cairn.db");
    let first = Store::open_waiting(&path, Duration::from_millis(5000)).unwrap();
    let second = Store::open_waiting(&path, Duration::from_millis(5000)).unwrap();
    let space = first.list_spaces().unwrap()[0].id;
    let page = first.create_node(space, None, "page", "Shared", None).unwrap();
    assert_eq!(second.get_node(page.id).unwrap().title, "Shared");
    assert_eq!(second.list_spaces().unwrap().len(), 1);
}
