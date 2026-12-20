use super::{first_space, new_store};
use serde_json::Value;

fn block_texts(content: &str) -> Vec<String> {
    let doc: Value = serde_json::from_str(content).unwrap();
    doc["content"]
        .as_array()
        .unwrap()
        .iter()
        .map(|block| block["content"][0]["text"].as_str().unwrap_or_default().to_string())
        .collect()
}

#[test]
fn the_first_capture_makes_a_top_level_inbox_page_in_the_first_space() {
    let store = new_store();
    let space = first_space(&store);
    let inbox = store.append_to_inbox("buy milk").unwrap();
    assert_eq!((inbox.title.as_str(), inbox.kind.as_str()), ("Inbox", "page"));
    assert_eq!((inbox.space_id, inbox.parent_id), (space, None));
    assert_eq!(block_texts(&store.get_page(inbox.id).unwrap().content), vec!["buy milk"]);
}

#[test]
fn later_captures_go_to_the_bottom_of_the_same_page() {
    let store = new_store();
    let first = store.append_to_inbox("one").unwrap();
    let second = store.append_to_inbox("two").unwrap();
    assert_eq!(first.id, second.id);
    assert_eq!(block_texts(&store.get_page(first.id).unwrap().content), vec!["one", "two"]);
    let inboxes = store.list_nodes(first.space_id).unwrap().into_iter().filter(|node| node.title == "Inbox").count();
    assert_eq!(inboxes, 1);
}

#[test]
fn a_capture_with_several_paragraphs_becomes_several_blocks() {
    let store = new_store();
    let inbox = store.append_to_inbox("a\n\nb").unwrap();
    assert_eq!(block_texts(&store.get_page(inbox.id).unwrap().content), vec!["a", "b"]);
}

#[test]
fn an_empty_capture_is_refused() {
    let store = new_store();
    assert!(store.append_to_inbox("  \n ").is_err());
    assert!(store.list_nodes(first_space(&store)).unwrap().iter().all(|node| node.title != "Inbox"));
}

#[test]
fn a_huge_capture_is_refused() {
    let store = new_store();
    assert!(store.append_to_inbox(&"x".repeat(50_001)).is_err());
}

#[test]
fn a_locked_inbox_refuses_and_keeps_its_text() {
    let store = new_store();
    let inbox = store.append_to_inbox("kept").unwrap();
    store.set_locked(inbox.id, true).unwrap();
    assert!(store.append_to_inbox("more").is_err());
    assert_eq!(block_texts(&store.get_page(inbox.id).unwrap().content), vec!["kept"]);
}

#[test]
fn a_trashed_inbox_is_replaced_by_a_new_one() {
    let store = new_store();
    let old = store.append_to_inbox("old").unwrap();
    store.trash_node(old.id).unwrap();
    let fresh = store.append_to_inbox("new").unwrap();
    assert_ne!(old.id, fresh.id);
    assert_eq!(block_texts(&store.get_page(fresh.id).unwrap().content), vec!["new"]);
}

#[test]
fn an_unreadable_saved_body_is_not_overwritten() {
    let store = new_store();
    let inbox = store.append_to_inbox("a").unwrap();
    store.save_page(inbox.id, "not json").unwrap();
    assert!(store.append_to_inbox("b").is_err());
    assert_eq!(store.get_page(inbox.id).unwrap().content, "not json");
}
