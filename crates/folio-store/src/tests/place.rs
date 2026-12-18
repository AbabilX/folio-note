use super::{first_space, new_store};

#[test]
fn a_nested_page_knows_its_path_depth_and_children() {
    let store = new_store();
    let space = first_space(&store);
    let top = store.create_node(space, None, "page", "Bhai", None).unwrap().id;
    let middle = store.create_node(space, Some(top), "page", "Untitled", None).unwrap().id;
    let inner = store.create_node(space, Some(middle), "page", "Deep", None).unwrap().id;
    store.create_node(space, Some(inner), "page", "Child one", None).unwrap();
    store.create_node(space, Some(inner), "page", "Child two", None).unwrap();

    let place = store.node_place(inner).unwrap();
    assert_eq!(place.path, vec!["Bhai", "Untitled", "Deep"]);
    assert_eq!(place.depth, 3);
    assert_eq!(place.children, 2);
    assert_eq!(place.max_depth, crate::MAX_DEPTH);
}

#[test]
fn a_top_level_page_has_depth_one() {
    let store = new_store();
    let space = first_space(&store);
    let page = store.create_node(space, None, "page", "Solo", None).unwrap().id;
    let place = store.node_place(page).unwrap();
    assert_eq!(place.path, vec!["Solo"]);
    assert_eq!(place.depth, 1);
    assert_eq!(place.children, 0);
}

#[test]
fn trashed_children_are_not_counted() {
    let store = new_store();
    let space = first_space(&store);
    let page = store.create_node(space, None, "page", "Parent", None).unwrap().id;
    let child = store.create_node(space, Some(page), "page", "Gone", None).unwrap().id;
    store.trash_node(child).unwrap();
    assert_eq!(store.node_place(page).unwrap().children, 0);
}
