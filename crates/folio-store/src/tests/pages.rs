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

#[test]
fn a_save_never_covers_text_the_editor_has_not_seen() {
    let store = super::new_store();
    let page = store.create_node(super::first_space(&store), None, "page", "P", None).unwrap();
    store.save_page(page.id, "one").unwrap();
    store.save_page_by_agent(page.id, "one agent").unwrap();
    assert_eq!(store.save_page_if_unchanged(page.id, "one", "one mine").unwrap(), Some("one agent".to_string()));
    assert_eq!(store.get_page(page.id).unwrap().content, "one agent");
    assert_eq!(store.save_page_if_unchanged(page.id, "one agent", "both").unwrap(), None);
    assert_eq!(store.get_page(page.id).unwrap().content, "both");
}

#[test]
fn text_that_is_saved_over_stays_in_the_page_history() {
    let store = super::new_store();
    let page = store.create_node(super::first_space(&store), None, "page", "P", None).unwrap();
    store.save_page(page.id, "first").unwrap();
    store.save_page(page.id, "other window").unwrap();
    store.save_page_over(page.id, "mine").unwrap();
    assert_eq!(store.get_page(page.id).unwrap().content, "mine");
    let kept: Vec<String> = store.list_versions(page.id).unwrap().iter().map(|v| store.get_version(v.id).unwrap().content).collect();
    assert!(kept.contains(&"other window".to_string()), "{kept:?}");
}
