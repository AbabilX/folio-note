use super::{first_space, new_store};

#[test]
fn creates_nodes_in_order() {
    let store = new_store();
    let space = first_space(&store);
    let a = store.create_node(space, None, "folder", "A", None).unwrap();
    let b = store.create_node(space, None, "page", "B", None).unwrap();
    assert_eq!((a.position, b.position), (0, 1));
    let titles: Vec<String> = store.list_nodes(space).unwrap().into_iter().map(|n| n.title).collect();
    assert_eq!(titles, vec!["A", "B"]);
}

#[test]
fn empty_title_becomes_untitled() {
    let store = new_store();
    let node = store.create_node(first_space(&store), None, "page", "  ", None).unwrap();
    assert_eq!(node.title, "Untitled");
}

#[test]
fn long_title_is_cut() {
    let store = new_store();
    let node = store.create_node(first_space(&store), None, "page", &"x".repeat(300), None).unwrap();
    assert_eq!(node.title.chars().count(), 200);
}

#[test]
fn refuses_unknown_kind() {
    let store = new_store();
    assert!(store.create_node(first_space(&store), None, "board", "x", None).is_err());
}

#[test]
fn page_can_hold_children() {
    let store = new_store();
    let space = first_space(&store);
    let page = store.create_node(space, None, "page", "P", None).unwrap();
    let child = store.create_node(space, Some(page.id), "page", "C", None).unwrap();
    assert_eq!(child.parent_id, Some(page.id));
}

#[test]
fn refuses_parent_in_another_space() {
    let store = new_store();
    store.create_space("Work", "💼").unwrap();
    let spaces = store.list_spaces().unwrap();
    let folder = store.create_node(spaces[0].id, None, "folder", "F", None).unwrap();
    assert!(store.create_node(spaces[1].id, Some(folder.id), "page", "x", None).is_err());
}

#[test]
fn refuses_missing_parent() {
    let store = new_store();
    assert!(store.create_node(first_space(&store), Some(999), "page", "x", None).is_err());
}

#[test]
fn refuses_file_as_parent() {
    let store = new_store();
    let space = first_space(&store);
    let att = store.save_attachment(b"abc", "a.txt", "text/plain", &super::temp_dir()).unwrap();
    let file = store.create_node(space, None, "file", "a", Some(&att.id)).unwrap();
    assert!(store.create_node(space, Some(file.id), "page", "x", None).is_err());
}

#[test]
fn file_node_needs_existing_attachment() {
    let store = new_store();
    let space = first_space(&store);
    assert!(store.create_node(space, None, "file", "a", None).is_err());
    assert!(store.create_node(space, None, "file", "a", Some("nope")).is_err());
}

#[test]
fn page_cannot_carry_attachment() {
    let store = new_store();
    let space = first_space(&store);
    let att = store.save_attachment(b"abc", "a.txt", "text/plain", &super::temp_dir()).unwrap();
    assert!(store.create_node(space, None, "page", "a", Some(&att.id)).is_err());
}

#[test]
fn renames_node() {
    let store = new_store();
    let node = store.create_node(first_space(&store), None, "page", "Old", None).unwrap();
    let renamed = store.rename_node(node.id, " New ", "📝").unwrap();
    assert_eq!((renamed.title.as_str(), renamed.icon.as_str()), ("New", "📝"));
}

#[test]
fn deleting_node_deletes_subtree() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "F", None).unwrap();
    let page = store.create_node(space, Some(folder.id), "page", "P", None).unwrap();
    store.create_node(space, Some(page.id), "page", "C", None).unwrap();
    store.create_node(space, None, "page", "Keep", None).unwrap();
    store.delete_node(folder.id).unwrap();
    let titles: Vec<String> = store.list_nodes(space).unwrap().into_iter().map(|n| n.title).collect();
    assert_eq!(titles, vec!["Keep"]);
}
