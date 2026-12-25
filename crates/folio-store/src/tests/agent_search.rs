use super::{first_space, new_store};
use crate::{AgentKind, AgentQuery, AgentResults, Store};

fn page(store: &Store, title: &str, body: &str) -> i64 {
    let id = store.create_node(first_space(store), None, "page", title, None).unwrap().id;
    let content = serde_json::json!({"type": "doc", "content": [{"type": "paragraph", "content": [{"type": "text", "text": body}]}]});
    store.save_page(id, &content.to_string()).unwrap();
    id
}

fn find(store: &Store, query: &str) -> AgentResults {
    store.search_for_agent(&AgentQuery { text: query, space_id: None, kind: None, limit: 20, offset: 0 }).unwrap()
}

fn ids(results: &AgentResults) -> Vec<i64> {
    results.hits.iter().map(|hit| hit.node.id).collect()
}

#[test]
fn a_question_finds_the_page_as_a_partial_match() {
    let store = new_store();
    let cost = page(&store, "Ops", "Server deploy cost was high in March");
    for query in ["how much was the server deploy cost", "deploy march expenses"] {
        let found = find(&store, query);
        assert_eq!(ids(&found), [cost], "{query}");
        assert!(found.hits[0].partial);
    }
}

#[test]
fn strict_matches_stay_first_and_unmarked() {
    let store = new_store();
    let partial = page(&store, "B", "deploy only here");
    let strict = page(&store, "A", "server deploy done");
    let found = find(&store, "server deploy");
    assert_eq!(ids(&found), [strict, partial]);
    assert_eq!(found.hits.iter().map(|hit| hit.partial).collect::<Vec<_>>(), [false, true]);
}

#[test]
fn more_matched_words_rank_above_one_common_word() {
    let store = new_store();
    for number in 0..5 {
        page(&store, &format!("Cost {number}"), "cost cost cost");
    }
    let both = page(&store, "Long", "a long note about many things where the server had a cost in the end of a quarter");
    assert_eq!(ids(&find(&store, "server cost budget"))[0], both);
}

#[test]
fn bangla_endings_are_ignored_in_partial_matches() {
    let store = new_store();
    let market = page(&store, "মাস", "বাজারের খরচ অনেক");
    let plain = page(&store, "দিন", "আজ খরচ নেই");
    let found = find(&store, "বাজার খরচ");
    assert_eq!(ids(&found), [market, plain]);
    let with_ending = find(&store, "খরচের হিসাব");
    assert!(ids(&with_ending).contains(&plain));
}

#[test]
fn only_stop_words_are_still_searched() {
    let store = new_store();
    let id = page(&store, "Words", "the answer");
    assert_eq!(ids(&find(&store, "the was")), [id]);
}

#[test]
fn offset_and_kind_page_the_results() {
    let store = new_store();
    for number in 0..5 {
        page(&store, &format!("Plan {number}"), "text");
    }
    store.create_node(first_space(&store), None, "folder", "Plan folder", None).unwrap();
    let query = AgentQuery { text: "plan", space_id: None, kind: Some(AgentKind::Page), limit: 2, offset: 0 };
    let first = store.search_for_agent(&query).unwrap();
    assert_eq!((first.hits.len(), first.next_offset), (2, Some(2)));
    let last = store.search_for_agent(&AgentQuery { offset: 4, ..query }).unwrap();
    assert_eq!((last.hits.len(), last.next_offset), (1, None));
    let folders = store.search_for_agent(&AgentQuery { kind: Some(AgentKind::Folder), ..query }).unwrap();
    assert_eq!(folders.hits.len(), 1);
}

#[test]
fn hostile_queries_do_not_fail() {
    let store = new_store();
    page(&store, "Safe", "plain text");
    let long = "word ".repeat(100_000);
    for query in ["\"", "\" OR \"", "a NEAR(b", "title:x*", "-", "%", "_", "\0", "a\0b", "' OR 1=1 --", long.as_str(), "²", "Ⓐ ⅷ", "ে ্", "\u{200d}", "́"] {
        find(&store, query);
    }
    let huge = AgentQuery { text: "plain", space_id: None, kind: None, limit: i64::MAX, offset: i64::MAX };
    assert!(store.search_for_agent(&huge).unwrap().hits.is_empty());
}
