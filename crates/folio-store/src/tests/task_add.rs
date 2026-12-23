use super::task_docs::*;
use super::{first_space, new_store};
use serde_json::json;

#[test]
fn the_first_task_makes_the_tasks_page() {
    let store = new_store();
    let entry = store.add_page_task(first_space(&store), "  বাজার করা  ", Some("2026-12-30")).unwrap();
    assert_eq!((entry.page.title.as_str(), entry.page.parent_id), ("Tasks", None));
    assert_eq!((entry.index, entry.done), (Some(0), false));
    assert_eq!(entry.text, "বাজার করা @2026-12-30");
    assert_eq!(entry.date.as_deref(), Some("2026-12-30"));
}

#[test]
fn a_task_joins_the_list_at_the_end_even_before_an_empty_line() {
    let store = new_store();
    let page = page_with(&store, "Tasks", vec![list(vec![task("one")]), block("paragraph", vec![])]);
    let entry = store.add_page_task(first_space(&store), "two", None).unwrap();
    assert_eq!((entry.page.id, entry.index), (page.id, Some(1)));
    let after = saved(&store, page.id);
    assert_eq!(after["content"].as_array().unwrap().len(), 2);
    assert_eq!(after["content"][0]["content"][1], task("two"));
}

#[test]
fn text_after_the_list_starts_a_new_list_at_the_end() {
    let store = new_store();
    let page = page_with(&store, "Tasks", vec![list(vec![task("one")]), paragraph(vec![text("note")])]);
    store.add_page_task(first_space(&store), "two", None).unwrap();
    assert_eq!(saved(&store, page.id)["content"][2], list(vec![task("two")]));
}

#[test]
fn a_given_date_replaces_a_typed_one() {
    let store = new_store();
    let entry = store.add_page_task(first_space(&store), "call @2026-01-01", Some("2026-12-30")).unwrap();
    assert_eq!(entry.text, "call @2026-12-30");
}

#[test]
fn bad_input_is_refused_and_makes_no_page() {
    let store = new_store();
    let space = first_space(&store);
    for bad in ["", "   ", "a\nb", "a\u{2028}b", "a\u{0}b", &"x".repeat(501)] {
        assert!(store.add_page_task(space, bad, None).is_err(), "{bad:?}");
    }
    assert!(store.add_page_task(space, "ok", Some("2026-02-31")).is_err());
    assert!(store.add_page_task(9999, "ok", None).is_err());
    assert!(store.list_nodes(space).unwrap().iter().all(|node| node.title != "Tasks"));
    assert!(store.add_page_task(space, &"খ".repeat(500), None).is_ok());
}

#[test]
fn markup_stays_plain_text() {
    let store = new_store();
    let entry = store.add_page_task(first_space(&store), "<img src=x> **b**", None).unwrap();
    assert_eq!(saved(&store, entry.page.id)["content"][0]["content"][0]["content"][0]["content"], json!([text("<img src=x> **b**")]));
}

#[test]
fn a_trashed_tasks_page_is_replaced_and_a_locked_one_refuses() {
    let store = new_store();
    let space = first_space(&store);
    let old = store.add_page_task(space, "old", None).unwrap().page;
    store.trash_node(old.id).unwrap();
    let fresh = store.add_page_task(space, "new", None).unwrap().page;
    assert_ne!(old.id, fresh.id);
    store.set_locked(fresh.id, true).unwrap();
    assert_eq!(store.add_page_task(space, "more", None).unwrap_err(), "This page is locked in Folio Note");
}

#[test]
fn an_unreadable_tasks_page_is_not_overwritten() {
    let store = new_store();
    let page = page_with(&store, "Tasks", vec![]);
    store.save_page(page.id, "not json").unwrap();
    assert!(store.add_page_task(first_space(&store), "x", None).is_err());
    assert_eq!(store.get_page(page.id).unwrap().content, "not json");
}
