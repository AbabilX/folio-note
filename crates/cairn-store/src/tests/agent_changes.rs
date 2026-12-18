use super::{first_space, new_store};

#[test]
fn records_and_lists_newest_first() {
    let store = new_store();
    let page = store.create_node(first_space(&store), None, "page", "P", None).unwrap();
    store.record_agent_change(page.id, "update_page", "old", "new").unwrap();
    store.record_agent_change(page.id, "append_to_page", "new", "newer").unwrap();
    let changes = store.list_agent_changes(page.id).unwrap();
    let tools: Vec<&str> = changes.iter().map(|c| c.tool.as_str()).collect();
    assert_eq!(tools, vec!["append_to_page", "update_page"]);
    assert_eq!((changes[1].before.as_str(), changes[1].after.as_str()), ("old", "new"));
    assert!(changes[0].created_at > 0);
}

#[test]
fn keeps_only_last_500_per_node() {
    let store = new_store();
    let space = first_space(&store);
    let page = store.create_node(space, None, "page", "P", None).unwrap();
    let other = store.create_node(space, None, "page", "Q", None).unwrap();
    store.record_agent_change(other.id, "update_page", "", "x").unwrap();
    for number in 0..510 {
        store.record_agent_change(page.id, "update_page", "", &number.to_string()).unwrap();
    }
    let changes = store.list_agent_changes(page.id).unwrap();
    assert_eq!(changes.len(), 500);
    assert_eq!(changes[0].after, "509");
    assert_eq!(changes[499].after, "10");
    assert_eq!(store.list_agent_changes(other.id).unwrap().len(), 1);
}
