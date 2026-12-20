use super::{first_space, new_store};
use crate::now_millis;

fn titles(store: &crate::Store, space: i64) -> Vec<String> {
    store.list_nodes(space).unwrap().into_iter().map(|node| node.title).collect()
}

#[test]
fn trashing_hides_the_whole_subtree() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "Folder", None).unwrap();
    let page = store.create_node(space, Some(folder.id), "page", "Inside", None).unwrap();
    store.create_node(space, None, "page", "Outside", None).unwrap();
    store.trash_node(folder.id).unwrap();
    assert_eq!(titles(&store, space), vec!["Outside"]);
    assert!(store.get_node(page.id).is_err());
    assert!(store.get_page(page.id).is_err());
}

#[test]
fn trash_lists_only_the_trashed_roots() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "Folder", None).unwrap();
    store.create_node(space, Some(folder.id), "page", "Inside", None).unwrap();
    store.trash_node(folder.id).unwrap();
    let trash: Vec<String> = store.list_trash(space).unwrap().into_iter().map(|node| node.title).collect();
    assert_eq!(trash, vec!["Folder"]);
}

#[test]
fn trashed_pages_are_not_found_by_search() {
    let store = new_store();
    let space = first_space(&store);
    let page = store.create_node(space, None, "page", "Secret plan", None).unwrap();
    store.trash_node(page.id).unwrap();
    assert!(store.search_nodes("secret", None).unwrap().is_empty());
}

#[test]
fn restore_brings_back_the_subtree_under_its_parent() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "Folder", None).unwrap();
    let page = store.create_node(space, Some(folder.id), "page", "Page", None).unwrap();
    store.create_node(space, Some(page.id), "page", "Child", None).unwrap();
    store.trash_node(page.id).unwrap();
    let restored = store.restore_node(page.id).unwrap();
    assert_eq!(restored.parent_id, Some(folder.id));
    let mut shown = titles(&store, space);
    shown.sort();
    assert_eq!(shown, vec!["Child", "Folder", "Page"]);
    assert!(store.list_trash(space).unwrap().is_empty());
}

#[test]
fn restore_goes_to_the_top_level_when_the_parent_is_trashed() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "Folder", None).unwrap();
    let page = store.create_node(space, Some(folder.id), "page", "Page", None).unwrap();
    store.trash_node(page.id).unwrap();
    store.trash_node(folder.id).unwrap();
    assert_eq!(store.list_trash(space).unwrap().len(), 2);
    let restored = store.restore_node(page.id).unwrap();
    assert_eq!(restored.parent_id, None);
    assert_eq!(titles(&store, space), vec!["Page"]);
}

#[test]
fn restoring_a_parent_keeps_a_child_trashed_earlier_in_trash() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "Folder", None).unwrap();
    let page = store.create_node(space, Some(folder.id), "page", "Page", None).unwrap();
    store.trash_node(page.id).unwrap();
    store.trash_node(folder.id).unwrap();
    store.restore_node(folder.id).unwrap();
    assert_eq!(titles(&store, space), vec!["Folder"]);
    assert_eq!(store.list_trash(space).unwrap()[0].id, page.id);
}

#[test]
fn delete_forever_removes_a_trashed_subtree() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "Folder", None).unwrap();
    store.create_node(space, Some(folder.id), "page", "Inside", None).unwrap();
    store.trash_node(folder.id).unwrap();
    store.delete_node(folder.id).unwrap();
    assert!(store.list_trash(space).unwrap().is_empty());
}

#[test]
fn purge_deletes_only_items_trashed_before_the_cutoff() {
    let store = new_store();
    let space = first_space(&store);
    let old = store.create_node(space, None, "page", "Old", None).unwrap();
    let fresh = store.create_node(space, None, "page", "Fresh", None).unwrap();
    store.trash_node(old.id).unwrap();
    store.trash_node(fresh.id).unwrap();
    let month_ago = now_millis() - 31 * 24 * 60 * 60 * 1000;
    store.conn.execute("UPDATE nodes SET trashed_at = ?1 WHERE id = ?2", [month_ago, old.id]).unwrap();
    let deleted = store.purge_trash(now_millis() - 30 * 24 * 60 * 60 * 1000).unwrap();
    assert_eq!(deleted, 1);
    let trash: Vec<i64> = store.list_trash(space).unwrap().into_iter().map(|node| node.id).collect();
    assert_eq!(trash, vec![fresh.id]);
}

#[test]
fn cannot_create_inside_a_trashed_folder() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "Folder", None).unwrap();
    store.trash_node(folder.id).unwrap();
    assert!(store.create_node(space, Some(folder.id), "page", "x", None).is_err());
}

fn child_titles(store: &crate::Store, space: i64, parent_id: Option<i64>) -> Vec<String> {
    let mut children: Vec<crate::Node> =
        store.list_nodes(space).unwrap().into_iter().filter(|node| node.parent_id == parent_id).collect();
    children.sort_by_key(|node| (node.position, node.id));
    children.into_iter().map(|node| node.title).collect()
}

#[test]
fn restore_puts_a_top_level_page_back_in_its_old_spot() {
    let store = new_store();
    let space = first_space(&store);
    store.create_node(space, None, "page", "Journal", None).unwrap();
    let colors = store.create_node(space, None, "page", "Colors Lab", None).unwrap();
    store.create_node(space, None, "page", "Stress", None).unwrap();
    store.trash_node(colors.id).unwrap();
    store.restore_node(colors.id).unwrap();
    assert_eq!(child_titles(&store, space, None), vec!["Journal", "Colors Lab", "Stress"]);
}

#[test]
fn restore_puts_a_page_back_between_its_siblings_in_a_folder() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "Folder", None).unwrap();
    store.create_node(space, Some(folder.id), "page", "One", None).unwrap();
    let two = store.create_node(space, Some(folder.id), "page", "Two", None).unwrap();
    store.create_node(space, Some(folder.id), "page", "Three", None).unwrap();
    store.trash_node(two.id).unwrap();
    store.create_node(space, Some(folder.id), "page", "Four", None).unwrap();
    store.restore_node(two.id).unwrap();
    assert_eq!(child_titles(&store, space, Some(folder.id)), vec!["One", "Two", "Three", "Four"]);
}

#[test]
fn restore_goes_to_the_end_when_its_old_parent_is_gone() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "Folder", None).unwrap();
    let page = store.create_node(space, Some(folder.id), "page", "Page", None).unwrap();
    store.create_node(space, None, "page", "Later", None).unwrap();
    store.trash_node(page.id).unwrap();
    store.trash_node(folder.id).unwrap();
    store.restore_node(page.id).unwrap();
    let top = child_titles(&store, space, None);
    assert_eq!(top.last().map(String::as_str), Some("Page"));
}
