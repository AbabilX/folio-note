use super::{first_space, new_store};

const LOCKED: &str = "This page is locked in Folio Note";

#[test]
fn a_locked_page_refuses_body_and_title_changes() {
    let store = new_store();
    let page = store.create_node(first_space(&store), None, "page", "Plan", None).unwrap();
    assert!(store.set_locked(page.id, true).unwrap().locked);
    assert_eq!(store.save_page(page.id, "{}").unwrap_err(), LOCKED);
    assert_eq!(store.save_page_by_agent(page.id, "{}").unwrap_err(), LOCKED);
    assert_eq!(store.rename_node(page.id, "New", "").unwrap_err(), LOCKED);
    assert_eq!(store.check_unlocked(page.id).unwrap_err(), LOCKED);
}

#[test]
fn unlocking_allows_changes_again() {
    let store = new_store();
    let page = store.create_node(first_space(&store), None, "page", "Plan", None).unwrap();
    store.set_locked(page.id, true).unwrap();
    assert!(!store.set_locked(page.id, false).unwrap().locked);
    store.save_page(page.id, "{}").unwrap();
}

#[test]
fn a_locked_page_can_still_be_moved_and_favorited_in_the_app() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "F", None).unwrap();
    let page = store.create_node(space, None, "page", "Plan", None).unwrap();
    store.set_locked(page.id, true).unwrap();
    store.move_node(page.id, Some(folder.id), 0).unwrap();
    store.set_favorite(page.id, true).unwrap();
}

#[test]
fn page_layout_is_saved_per_page() {
    let store = new_store();
    let page = store.create_node(first_space(&store), None, "page", "Plan", None).unwrap();
    assert_eq!(page.layout, "");
    let layout = "{\"font\":\"serif\",\"small\":true,\"full\":false}";
    assert_eq!(store.set_layout(page.id, layout).unwrap().layout, layout);
    assert!(store.set_layout(page.id, &"x".repeat(600)).is_err());
}
