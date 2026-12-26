use super::{first_space, new_store};
use crate::Store;

fn page(store: &Store, title: &str, body: &str) -> i64 {
    let id = store.create_node(first_space(store), None, "page", title, None).unwrap().id;
    let content = serde_json::json!({"type": "doc", "content": [{"type": "paragraph", "content": [{"type": "text", "text": body}]}]});
    store.save_page(id, &content.to_string()).unwrap();
    id
}

fn found(store: &Store, query: &str, limit: i64, offset: i64) -> Vec<i64> {
    store.search_text(query, None, limit, offset).unwrap().iter().map(|hit| hit.node_id).collect()
}

#[test]
fn an_exact_number_in_the_text_comes_before_longer_numbers() {
    let store = new_store();
    for number in 120..160 {
        page(&store, &format!("Note {number}"), &format!("order {number} was paid"));
    }
    let exact = page(&store, "Payments", "a long line about many things and then order 12 which came late");
    for query in ["order 12", "12", "ORDER 12"] {
        assert_eq!(found(&store, query, 5, 0)[0], exact, "{query}");
    }
    assert_eq!(found(&store, "order 1", 100, 0).len(), 41);
}

#[test]
fn an_exact_title_word_comes_before_a_longer_one() {
    let store = new_store();
    page(&store, "বাজারের হিসাব", "বাজার বাজার");
    let market = page(&store, "বাজার", "তালিকা");
    assert_eq!(found(&store, "বাজার", 5, 0)[0], market);
}

#[test]
fn a_longer_title_word_still_beats_a_mention_in_the_text() {
    let store = new_store();
    page(&store, "Diary", "one plan among many other things that happened on that long day");
    let plans = page(&store, "Plans", "everything for the summer");
    assert_eq!(found(&store, "plan", 5, 0)[0], plans);
}

#[test]
fn pages_of_results_neither_repeat_nor_skip() {
    let store = new_store();
    for number in 0..25 {
        page(&store, &format!("Room {number}"), "room 1 and room 12");
    }
    let all = found(&store, "room 1", 100, 0);
    let in_parts: Vec<i64> = (0..3).flat_map(|part| found(&store, "room 1", 10, part * 10)).collect();
    assert_eq!((all.len(), &in_parts), (25, &all));
}
