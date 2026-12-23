use super::{first_space, new_store, temp_dir};

#[test]
fn checked_save_refuses_a_changed_page() {
    let store = new_store();
    let page = store.create_node(first_space(&store), None, "page", "P", None).unwrap();
    store.save_page(page.id, "one").unwrap();
    store.save_page_by_agent_checked(page.id, "one", "two").unwrap();
    assert_eq!(store.get_page(page.id).unwrap().content, "two");
    let refused = store.save_page_by_agent_checked(page.id, "one", "three").unwrap_err();
    assert!(refused.contains("changed"), "{refused}");
    assert_eq!(store.get_page(page.id).unwrap().content, "two");
    let sources: Vec<String> = store.list_versions(page.id).unwrap().iter().map(|v| v.source.clone()).collect();
    assert!(sources.contains(&"agent".to_string()));
}

#[test]
fn checked_save_refuses_locked_pages() {
    let store = new_store();
    let page = store.create_node(first_space(&store), None, "page", "P", None).unwrap();
    store.set_locked(page.id, true).unwrap();
    assert!(store.save_page_by_agent_checked(page.id, "", "x").unwrap_err().contains("locked"));
}

#[test]
fn file_attachment_swaps_only_from_the_expected_one() {
    let store = new_store();
    let dir = temp_dir();
    let first = store.save_attachment(b"one", "a.md", "text/markdown", &dir).unwrap();
    let second = store.save_attachment(b"two", "a.md", "text/markdown", &dir).unwrap();
    let file = store.create_node(first_space(&store), None, "file", "a.md", Some(&first.id)).unwrap();
    store.set_file_attachment(file.id, &first.id, &second.id).unwrap();
    assert_eq!(store.get_node(file.id).unwrap().attachment_id.as_deref(), Some(second.id.as_str()));
    assert!(store.set_file_attachment(file.id, &first.id, &second.id).unwrap_err().contains("changed"));
    let page = store.create_node(first_space(&store), None, "page", "P", None).unwrap();
    assert!(store.set_file_attachment(page.id, &first.id, &second.id).is_err());
    let _ = std::fs::remove_dir_all(dir);
}

#[test]
fn text_sources_skip_trash_and_folders() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "F", None).unwrap();
    let kept = store.create_node(space, Some(folder.id), "page", "Kept", None).unwrap();
    let gone = store.create_node(space, None, "page", "Gone", None).unwrap();
    store.trash_node(gone.id).unwrap();
    let mut seen = Vec::new();
    store
        .each_text_source(Some(space), &mut |node, _content| {
            seen.push(node.id);
            true
        })
        .unwrap();
    assert_eq!(seen, vec![kept.id]);
}

#[test]
fn a_change_by_an_agent_starts_from_the_newest_text() {
    let store = new_store();
    let page = store.create_node(first_space(&store), None, "page", "P", None).unwrap();
    store.save_page(page.id, "one").unwrap();
    store.change_page_by_agent(page.id, "append_to_page", |body| Ok(Some(format!("{body} two")))).unwrap();
    assert_eq!(store.get_page(page.id).unwrap().content, "one two");
    let change = &store.list_agent_changes(page.id).unwrap()[0];
    assert_eq!((change.tool.as_str(), change.before.as_str(), change.after.as_str()), ("append_to_page", "one", "one two"));
}

#[test]
fn a_refused_or_empty_change_by_an_agent_writes_nothing() {
    let store = new_store();
    let page = store.create_node(first_space(&store), None, "page", "P", None).unwrap();
    store.save_page(page.id, "one").unwrap();
    assert_eq!(store.change_page_by_agent(page.id, "x", |_| Err("no".to_string())).unwrap_err(), "no");
    store.change_page_by_agent(page.id, "x", |_| Ok(None)).unwrap();
    assert!(store.list_agent_changes(page.id).unwrap().is_empty());
    store.set_locked(page.id, true).unwrap();
    assert!(store.change_page_by_agent(page.id, "x", |_| Ok(Some("two".to_string()))).unwrap_err().contains("locked"));
    assert_eq!(store.get_page(page.id).unwrap().content, "one");
}
