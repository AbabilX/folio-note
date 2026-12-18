use super::{first_space, new_store};

#[test]
fn favorite_is_set_and_cleared() {
    let store = new_store();
    let space = first_space(&store);
    let page = store.create_node(space, None, "page", "Plan", None).unwrap();
    assert_eq!(page.favorite_at, None);
    assert!(store.set_favorite(page.id, true).unwrap().favorite_at.is_some());
    assert_eq!(store.set_favorite(page.id, false).unwrap().favorite_at, None);
}

#[test]
fn favoriting_again_keeps_the_first_time() {
    let store = new_store();
    let page = store.create_node(first_space(&store), None, "page", "Plan", None).unwrap();
    let first = store.set_favorite(page.id, true).unwrap().favorite_at;
    std::thread::sleep(std::time::Duration::from_millis(3));
    assert_eq!(store.set_favorite(page.id, true).unwrap().favorite_at, first);
}

#[test]
fn cannot_favorite_a_trashed_item() {
    let store = new_store();
    let page = store.create_node(first_space(&store), None, "page", "Plan", None).unwrap();
    store.trash_node(page.id).unwrap();
    assert!(store.set_favorite(page.id, true).is_err());
}
