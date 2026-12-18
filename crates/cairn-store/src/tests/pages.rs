use super::{first_space, new_store};

#[test]
fn new_page_is_empty() {
    let store = new_store();
    let node = store.create_node(first_space(&store), None, "page", "P", None).unwrap();
    let page = store.get_page(node.id).unwrap();
    assert_eq!((page.title.as_str(), page.content.as_str()), ("P", ""));
}

#[test]
fn saves_and_reads_content() {
    let store = new_store();
    let node = store.create_node(first_space(&store), None, "page", "P", None).unwrap();
    store.save_page(node.id, "{\"type\":\"doc\"}").unwrap();
    assert_eq!(store.get_page(node.id).unwrap().content, "{\"type\":\"doc\"}");
}

#[test]
fn save_bumps_updated_at() {
    let store = new_store();
    let space = first_space(&store);
    let node = store.create_node(space, None, "page", "P", None).unwrap();
    std::thread::sleep(std::time::Duration::from_millis(5));
    store.save_page(node.id, "x").unwrap();
    let after = store.list_nodes(space).unwrap()[0].updated_at;
    assert!(after > node.updated_at);
}

#[test]
fn only_pages_have_bodies() {
    let store = new_store();
    let folder = store.create_node(first_space(&store), None, "folder", "F", None).unwrap();
    assert!(store.get_page(folder.id).is_err());
    assert!(store.save_page(folder.id, "x").is_err());
    assert!(store.get_page(999).is_err());
}

#[test]
fn refuses_too_big_page() {
    let store = new_store();
    let node = store.create_node(first_space(&store), None, "page", "P", None).unwrap();
    let big = "a".repeat(5 * 1024 * 1024 + 1);
    assert!(store.save_page(node.id, &big).is_err());
    assert!(store.save_page(node.id, &big[1..]).is_ok());
}
