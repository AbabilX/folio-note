use super::{first_space, new_store};
use crate::Store;

fn titles_under(store: &Store, space: i64, parent: Option<i64>) -> Vec<(String, i64)> {
    store
        .list_nodes(space)
        .unwrap()
        .into_iter()
        .filter(|n| n.parent_id == parent)
        .map(|n| (n.title, n.position))
        .collect()
}

fn names(list: &[(&str, i64)]) -> Vec<(String, i64)> {
    list.iter().map(|(t, p)| (t.to_string(), *p)).collect()
}

#[test]
fn moves_within_same_parent() {
    let store = new_store();
    let space = first_space(&store);
    let a = store.create_node(space, None, "page", "A", None).unwrap();
    store.create_node(space, None, "page", "B", None).unwrap();
    store.create_node(space, None, "page", "C", None).unwrap();
    store.move_node(a.id, None, 2).unwrap();
    assert_eq!(titles_under(&store, space, None), names(&[("B", 0), ("C", 1), ("A", 2)]));
}

#[test]
fn moves_into_folder_and_renumbers_both_sides() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "F", None).unwrap();
    let a = store.create_node(space, None, "page", "A", None).unwrap();
    store.create_node(space, None, "page", "B", None).unwrap();
    store.create_node(space, Some(folder.id), "page", "X", None).unwrap();
    store.move_node(a.id, Some(folder.id), 0).unwrap();
    assert_eq!(titles_under(&store, space, None), names(&[("F", 0), ("B", 1)]));
    assert_eq!(titles_under(&store, space, Some(folder.id)), names(&[("A", 0), ("X", 1)]));
}

#[test]
fn clamps_index() {
    let store = new_store();
    let space = first_space(&store);
    let a = store.create_node(space, None, "page", "A", None).unwrap();
    store.create_node(space, None, "page", "B", None).unwrap();
    store.move_node(a.id, None, 99).unwrap();
    assert_eq!(titles_under(&store, space, None), names(&[("B", 0), ("A", 1)]));
    store.move_node(a.id, None, -5).unwrap();
    assert_eq!(titles_under(&store, space, None), names(&[("A", 0), ("B", 1)]));
}

#[test]
fn refuses_moving_into_itself_or_descendant() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "F", None).unwrap();
    let inner = store.create_node(space, Some(folder.id), "folder", "I", None).unwrap();
    assert!(store.move_node(folder.id, Some(folder.id), 0).is_err());
    assert!(store.move_node(folder.id, Some(inner.id), 0).is_err());
}

#[test]
fn refuses_moving_to_other_space_or_under_file() {
    let store = new_store();
    store.create_space("Work", "💼").unwrap();
    let spaces = store.list_spaces().unwrap();
    let a = store.create_node(spaces[0].id, None, "page", "A", None).unwrap();
    let other = store.create_node(spaces[1].id, None, "folder", "O", None).unwrap();
    assert!(store.move_node(a.id, Some(other.id), 0).is_err());
    let att = store.save_attachment(b"z", "z.txt", "text/plain", &super::temp_dir()).unwrap();
    let file = store.create_node(spaces[0].id, None, "file", "z", Some(&att.id)).unwrap();
    assert!(store.move_node(a.id, Some(file.id), 0).is_err());
}

#[test]
fn refuses_moving_missing_node() {
    let store = new_store();
    assert!(store.move_node(12345, None, 0).is_err());
}

#[test]
fn moves_folder_subtree_across_spaces() {
    let store = new_store();
    let home = first_space(&store);
    let work = store.create_space("Work", "💼").unwrap().id;
    let folder = store.create_node(home, None, "folder", "F", None).unwrap();
    let child = store.create_node(home, Some(folder.id), "page", "Child", None).unwrap();
    let grand = store.create_node(home, Some(child.id), "page", "Grand", None).unwrap();
    store.create_node(home, None, "page", "Stay", None).unwrap();
    let dest = store.create_node(work, None, "folder", "Dest", None).unwrap();

    store.move_node_to_space(folder.id, work, Some(dest.id), 0).unwrap();

    assert_eq!(titles_under(&store, home, None), names(&[("Stay", 0)]));
    assert_eq!(titles_under(&store, work, Some(dest.id)), names(&[("F", 0)]));
    assert_eq!(store.get_node(folder.id).unwrap().space_id, work);
    assert_eq!(store.get_node(child.id).unwrap().space_id, work);
    assert_eq!(store.get_node(grand.id).unwrap().space_id, work);
    assert!(store.move_node_to_space(folder.id, 99999, None, 0).is_err());
}
