use super::{first_space, new_store};
use crate::Store;

fn doc(text: &str) -> String {
    format!(r#"{{"type":"doc","content":[{{"type":"paragraph","content":[{{"type":"text","text":"{text}"}}]}}]}}"#)
}

fn found_ids(store: &Store, query: &str) -> Vec<i64> {
    store.search_text(query, None, 20, 0).unwrap().into_iter().map(|found| found.node_id).collect()
}

#[test]
fn finds_words_in_the_page_body_with_a_marked_snippet() {
    let store = new_store();
    let page = store.create_node(first_space(&store), None, "page", "Groceries", None).unwrap();
    store.save_page(page.id, &doc("buy fresh mangoes today")).unwrap();
    let found = store.search_text("mango", None, 20, 0).unwrap();
    assert_eq!(found.len(), 1);
    assert_eq!(found[0].node_id, page.id);
    assert_eq!(found[0].title, "Groceries");
    assert!(found[0].snippet.contains("\u{1}mangoes\u{2}"));
    assert!(!found[0].snippet.contains("\"type\""));
}

#[test]
fn finds_titles_and_follows_renames() {
    let store = new_store();
    let page = store.create_node(first_space(&store), None, "page", "Old name", None).unwrap();
    assert_eq!(found_ids(&store, "old"), vec![page.id]);
    store.rename_node(page.id, "Fresh name", "").unwrap();
    assert!(found_ids(&store, "old").is_empty());
    assert_eq!(found_ids(&store, "fresh"), vec![page.id]);
}

#[test]
fn title_matches_rank_above_body_matches() {
    let store = new_store();
    let space = first_space(&store);
    let in_body = store.create_node(space, None, "page", "Notes", None).unwrap();
    store.save_page(in_body.id, &doc("a short word about budget here")).unwrap();
    let in_title = store.create_node(space, None, "page", "Budget", None).unwrap();
    assert_eq!(found_ids(&store, "budget"), vec![in_title.id, in_body.id]);
}

#[test]
fn trash_restore_and_delete_are_followed() {
    let store = new_store();
    let space = first_space(&store);
    let page = store.create_node(space, None, "page", "Secret plan", None).unwrap();
    store.trash_node(page.id).unwrap();
    assert!(found_ids(&store, "secret").is_empty());
    store.restore_node(page.id).unwrap();
    assert_eq!(found_ids(&store, "secret"), vec![page.id]);
    store.delete_node(page.id).unwrap();
    assert!(found_ids(&store, "secret").is_empty());
}

#[test]
fn folders_and_other_spaces_are_left_out() {
    let store = new_store();
    let home = first_space(&store);
    let work = store.create_space("Work", "").unwrap().id;
    store.create_node(home, None, "folder", "plan folder", None).unwrap();
    store.create_node(home, None, "page", "plan home", None).unwrap();
    let in_work = store.create_node(work, None, "page", "plan work", None).unwrap();
    let found = store.search_text("plan", Some(work), 20, 0).unwrap();
    assert_eq!(found.iter().map(|f| f.node_id).collect::<Vec<_>>(), vec![in_work.id]);
    assert_eq!(found[0].space_id, work);
    assert_eq!(found_ids(&store, "plan").len(), 2);
}

#[test]
fn bangla_words_and_prefixes_are_found() {
    let store = new_store();
    let space = first_space(&store);
    let page = store.create_node(space, None, "page", "গান", None).unwrap();
    store.save_page(page.id, &doc("আমার সোনার বাংলা। বাংলাদেশের কৃষ্ণচূড়া র‍্যাব")).unwrap();
    let other = store.create_node(space, None, "page", "অন্য", None).unwrap();
    store.save_page(other.id, &doc("সবুজ মাঠ")).unwrap();
    assert_eq!(found_ids(&store, "সোনার"), vec![page.id]);
    assert_eq!(found_ids(&store, "বাংলাদেশ"), vec![page.id]);
    assert_eq!(found_ids(&store, "কৃষ্ণচূড়া"), vec![page.id]);
    assert_eq!(found_ids(&store, "র‍্যাব"), vec![page.id]);
    assert!(found_ids(&store, "সর").is_empty());
    assert!(found_ids(&store, "দেশের").is_empty());
    let snippet = &store.search_text("সোনার", None, 20, 0).unwrap()[0].snippet;
    assert!(snippet.contains("\u{1}সোনার\u{2}"));
}

#[test]
fn accents_are_ignored() {
    let store = new_store();
    let page = store.create_node(first_space(&store), None, "page", "Café trip", None).unwrap();
    assert_eq!(found_ids(&store, "cafe"), vec![page.id]);
}

#[test]
fn hostile_queries_never_fail() {
    let store = new_store();
    store.create_node(first_space(&store), None, "page", "plain", None).unwrap();
    for query in ["\"", "(", ")", "*", "NEAR(a b)", "a OR", "NOT", "-x", "title:plain", "^", "\"\"\"", "", "a AND (b"] {
        assert!(store.search_text(query, None, 20, 0).is_ok(), "{query}");
    }
    assert!(found_ids(&store, "plain OR").is_empty());
}

#[test]
fn limit_and_offset_page_through_results() {
    let store = new_store();
    let space = first_space(&store);
    for number in 0..5 {
        store.create_node(space, None, "page", &format!("item {number}"), None).unwrap();
    }
    assert_eq!(store.search_text("item", None, 2, 0).unwrap().len(), 2);
    assert_eq!(store.search_text("item", None, 2, 4).unwrap().len(), 1);
    assert_eq!(store.search_text("item", None, 500, 0).unwrap().len(), 5);
}

#[test]
fn duplicated_and_agent_written_pages_are_found() {
    let store = new_store();
    let page = store.create_node(first_space(&store), None, "page", "Original", None).unwrap();
    store.save_page_by_agent(page.id, &doc("written by robot")).unwrap();
    store.duplicate_node(page.id).unwrap();
    assert_eq!(found_ids(&store, "robot").len(), 2);
}

#[test]
fn match_marks_typed_into_a_page_are_not_kept() {
    let store = new_store();
    let page = store.create_node(first_space(&store), None, "page", "Marks", None).unwrap();
    store.save_page(page.id, &doc("fake \\u0001mark\\u0002 word")).unwrap();
    let snippet = &store.search_text("word", None, 20, 0).unwrap()[0].snippet;
    assert_eq!(snippet.matches('\u{1}').count(), 1);
}
