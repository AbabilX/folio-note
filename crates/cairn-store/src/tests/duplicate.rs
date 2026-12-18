use super::{first_space, new_store};

#[test]
fn duplicate_copies_the_page_right_below_the_original() {
    let store = new_store();
    let space = first_space(&store);
    let page = store.create_node(space, None, "page", "Plan", None).unwrap();
    store.create_node(space, None, "page", "After", None).unwrap();
    store.rename_node(page.id, "Plan", "📘").unwrap();
    store.save_page(page.id, "{\"type\":\"doc\"}").unwrap();
    let copy = store.duplicate_node(page.id).unwrap();
    assert_eq!((copy.title.as_str(), copy.icon.as_str()), ("Plan (copy)", "📘"));
    assert_eq!(store.get_page(copy.id).unwrap().content, "{\"type\":\"doc\"}");
    let titles: Vec<String> = store.list_nodes(space).unwrap().into_iter().map(|node| node.title).collect();
    assert_eq!(titles, vec!["Plan", "Plan (copy)", "After"]);
}

#[test]
fn duplicate_copies_the_whole_subtree() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "Folder", None).unwrap();
    let page = store.create_node(space, Some(folder.id), "page", "Page", None).unwrap();
    store.create_node(space, Some(page.id), "page", "Deep", None).unwrap();
    let copy = store.duplicate_node(folder.id).unwrap();
    let nodes = store.list_nodes(space).unwrap();
    let copied_page = nodes.iter().find(|node| node.parent_id == Some(copy.id)).unwrap();
    assert_eq!(copied_page.title, "Page");
    let deep = nodes.iter().find(|node| node.parent_id == Some(copied_page.id)).unwrap();
    assert_eq!(deep.title, "Deep");
    assert_eq!(nodes.len(), 6);
}

#[test]
fn duplicate_shares_the_attachment_of_a_file() {
    let store = new_store();
    let space = first_space(&store);
    let dir = super::temp_dir();
    let attachment = store.save_attachment(b"hello", "a.txt", "text/plain", &dir).unwrap();
    let file = store.create_node(space, None, "file", "a.txt", Some(&attachment.id)).unwrap();
    let copy = store.duplicate_node(file.id).unwrap();
    assert_eq!(copy.attachment_id, Some(attachment.id));
}

#[test]
fn duplicate_skips_trashed_children() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "Folder", None).unwrap();
    let gone = store.create_node(space, Some(folder.id), "page", "Gone", None).unwrap();
    store.trash_node(gone.id).unwrap();
    store.duplicate_node(folder.id).unwrap();
    assert_eq!(store.list_nodes(space).unwrap().len(), 2);
}
