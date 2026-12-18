use super::{first_space, new_store, temp_dir};
use crate::{MAX_ESSENTIALS, Store};

fn pinned_ids(store: &Store) -> Vec<i64> {
    store.list_essentials().unwrap().into_iter().map(|node| node.id).collect()
}

fn make_pages(store: &Store, count: usize) -> Vec<i64> {
    let space = first_space(store);
    (0..count)
        .map(|number| store.create_node(space, None, "page", &format!("Page {number}"), None).unwrap().id)
        .collect()
}

#[test]
fn pins_keep_the_order_they_were_added() {
    let store = new_store();
    let pages = make_pages(&store, 3);
    store.pin_essential(pages[2]).unwrap();
    store.pin_essential(pages[0]).unwrap();
    assert_eq!(pinned_ids(&store), vec![pages[2], pages[0]]);
}

#[test]
fn pinning_twice_keeps_one_pin() {
    let store = new_store();
    let pages = make_pages(&store, 1);
    store.pin_essential(pages[0]).unwrap();
    store.pin_essential(pages[0]).unwrap();
    assert_eq!(pinned_ids(&store), vec![pages[0]]);
}

#[test]
fn pins_from_every_space_show_together() {
    let store = new_store();
    let other_space = store.create_space("Work", "").unwrap().id;
    let here = make_pages(&store, 1)[0];
    let there = store.create_node(other_space, None, "page", "Elsewhere", None).unwrap().id;
    store.pin_essential(here).unwrap();
    store.pin_essential(there).unwrap();
    assert_eq!(pinned_ids(&store), vec![here, there]);
}

#[test]
fn no_more_than_twelve_pins() {
    let store = new_store();
    let pages = make_pages(&store, MAX_ESSENTIALS as usize + 1);
    for id in &pages[..MAX_ESSENTIALS as usize] {
        store.pin_essential(*id).unwrap();
    }
    let error = store.pin_essential(pages[MAX_ESSENTIALS as usize]).unwrap_err();
    assert!(error.contains("full"));
    assert_eq!(pinned_ids(&store).len(), MAX_ESSENTIALS as usize);
}

#[test]
fn unpin_removes_only_that_pin() {
    let store = new_store();
    let pages = make_pages(&store, 2);
    store.pin_essential(pages[0]).unwrap();
    store.pin_essential(pages[1]).unwrap();
    store.unpin_essential(pages[0]).unwrap();
    assert_eq!(pinned_ids(&store), vec![pages[1]]);
}

#[test]
fn a_pin_can_move_to_a_new_place() {
    let store = new_store();
    let pages = make_pages(&store, 3);
    for id in &pages {
        store.pin_essential(*id).unwrap();
    }
    store.move_essential(pages[2], 0).unwrap();
    assert_eq!(pinned_ids(&store), vec![pages[2], pages[0], pages[1]]);
    store.move_essential(pages[2], 99).unwrap();
    assert_eq!(pinned_ids(&store), vec![pages[0], pages[1], pages[2]]);
}

#[test]
fn moving_an_unpinned_item_fails() {
    let store = new_store();
    let pages = make_pages(&store, 1);
    assert!(store.move_essential(pages[0], 0).is_err());
}

#[test]
fn cannot_pin_a_missing_or_trashed_item() {
    let store = new_store();
    let pages = make_pages(&store, 1);
    assert!(store.pin_essential(9999).is_err());
    store.trash_node(pages[0]).unwrap();
    assert!(store.pin_essential(pages[0]).is_err());
}

#[test]
fn trashing_a_folder_unpins_everything_inside_for_good() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "Folder", None).unwrap().id;
    let inside = store.create_node(space, Some(folder), "page", "Inside", None).unwrap().id;
    store.pin_essential(inside).unwrap();
    store.trash_node(folder).unwrap();
    assert!(pinned_ids(&store).is_empty());
    store.restore_node(folder).unwrap();
    assert!(pinned_ids(&store).is_empty());
}

#[test]
fn deleting_an_item_removes_its_pin() {
    let store = new_store();
    let pages = make_pages(&store, 1);
    store.pin_essential(pages[0]).unwrap();
    store.delete_node(pages[0]).unwrap();
    assert!(pinned_ids(&store).is_empty());
}

#[test]
fn pins_survive_reopening_the_database() {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("folio.db");
    let store = Store::open(&path).unwrap();
    let page = make_pages(&store, 1)[0];
    store.pin_essential(page).unwrap();
    drop(store);
    assert_eq!(pinned_ids(&Store::open(&path).unwrap()), vec![page]);
}

#[test]
fn folders_cannot_be_pinned() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "Work", None).unwrap().id;
    assert!(store.pin_essential(folder).is_err());
    assert!(pinned_ids(&store).is_empty());
}

#[test]
fn old_folder_pins_are_left_out_and_cleared() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "Work", None).unwrap().id;
    store.conn.execute("INSERT INTO essentials (node_id, position) VALUES (?1, 0)", [folder]).unwrap();
    assert!(pinned_ids(&store).is_empty());
    store.clear_folder_pins().unwrap();
    let left: i64 = store.conn.query_row("SELECT COUNT(*) FROM essentials", [], |row| row.get(0)).unwrap();
    assert_eq!(left, 0);
}
