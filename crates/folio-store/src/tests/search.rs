use super::{first_space, new_store};

fn ids(found: Vec<crate::SearchCandidate>) -> Vec<i64> {
    let mut ids: Vec<i64> = found.into_iter().map(|c| c.node.id).collect();
    ids.sort();
    ids
}

#[test]
fn finds_by_title_ignoring_case() {
    let store = new_store();
    let space = first_space(&store);
    let page = store.create_node(space, None, "page", "Meeting Notes", None).unwrap();
    store.create_node(space, None, "folder", "Other", None).unwrap();
    assert_eq!(ids(store.search_nodes("meeting", None).unwrap()), vec![page.id]);
}

#[test]
fn finds_by_content_and_returns_it() {
    let store = new_store();
    let page = store.create_node(first_space(&store), None, "page", "P", None).unwrap();
    store.save_page(page.id, r#"{"text":"say \"hello\" there"}"#).unwrap();
    let found = store.search_nodes("\"hello\"", None).unwrap();
    assert_eq!(found.len(), 1);
    assert!(found[0].content.contains("hello"));
}

#[test]
fn wildcards_are_literal() {
    let store = new_store();
    let space = first_space(&store);
    store.create_node(space, None, "page", "plain", None).unwrap();
    let percent = store.create_node(space, None, "page", "100% done", None).unwrap();
    assert_eq!(ids(store.search_nodes("%", None).unwrap()), vec![percent.id]);
    assert!(store.search_nodes("_", None).unwrap().is_empty());
}

#[test]
fn limits_to_one_space() {
    let store = new_store();
    let home = first_space(&store);
    let work = store.create_space("Work", "").unwrap().id;
    store.create_node(home, None, "page", "plan", None).unwrap();
    let in_work = store.create_node(work, None, "page", "plan", None).unwrap();
    assert_eq!(ids(store.search_nodes("plan", Some(work)).unwrap()), vec![in_work.id]);
    assert_eq!(store.search_nodes("plan", None).unwrap().len(), 2);
}

#[test]
fn folder_and_file_titles_skip_pages() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "Plan 100%", None).unwrap();
    store.create_node(space, None, "page", "Plan page", None).unwrap();
    let found = store.search_folder_and_file_titles("plan", None).unwrap();
    assert_eq!(found.into_iter().map(|node| node.id).collect::<Vec<_>>(), vec![folder.id]);
    assert_eq!(store.search_folder_and_file_titles("%", None).unwrap().len(), 1);
}
