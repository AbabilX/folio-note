use super::task_docs::*;
use super::temp_dir;
use crate::Store;
use serde_json::json;
use std::thread;

const CHANGED: &str = "This task changed. Look at the page and try again.";

#[test]
fn ticking_changes_only_that_item() {
    let nested = item(false, vec![paragraph(vec![text("parent")]), list(vec![task("child")])]);
    let (store, id) = store_with(vec![list(vec![nested])]);
    store.set_page_task(id, 1, "child", true).unwrap();
    let after = saved(&store, id);
    let parent = &after["content"][0]["content"][0];
    assert_eq!(parent["attrs"]["checked"], json!(false));
    assert_eq!(parent["content"][1]["content"][0]["attrs"]["checked"], json!(true));
}

#[test]
fn a_moved_or_edited_task_is_refused_and_nothing_changes() {
    let (store, id) = store_with(vec![list(vec![task("one"), task("two")])]);
    let before = store.get_page(id).unwrap().content;
    assert_eq!(store.set_page_task(id, 0, "two", true).unwrap_err(), CHANGED);
    assert_eq!(store.set_page_task(id, 9, "two", true).unwrap_err(), CHANGED);
    assert_eq!(store.set_page_task_date(id, 1, "one", Some("2026-12-30")).unwrap_err(), CHANGED);
    assert_eq!(store.get_page(id).unwrap().content, before);
}

#[test]
fn locked_and_trashed_pages_are_refused() {
    let (store, id) = store_with(vec![list(vec![task("a")])]);
    store.set_locked(id, true).unwrap();
    assert_eq!(store.set_page_task(id, 0, "a", true).unwrap_err(), "This page is locked in Folio Note");
    assert!(store.set_page_task_date(id, 0, "a", Some("2026-12-30")).is_err());
    store.set_locked(id, false).unwrap();
    store.trash_node(id).unwrap();
    assert!(store.set_page_task(id, 0, "a", true).is_err());
}

#[test]
fn a_tick_keeps_a_version_and_updates_search() {
    let (store, id) = store_with(vec![list(vec![task("a")])]);
    store.set_page_task_date(id, 0, "a", Some("2026-12-30")).unwrap();
    assert!(!store.list_versions(id).unwrap().is_empty());
    assert_eq!(store.search_text("2026", None, 10, 0).unwrap().len(), 1);
}

#[test]
fn a_date_is_appended_replaced_and_removed_keeping_marks() {
    let inline = vec![text("pay "), marked("rent", "bold")];
    let (store, id) = store_with(vec![list(vec![item(false, vec![paragraph(inline)])])]);
    let inline_of = |store: &Store| saved(store, id)["content"][0]["content"][0]["content"][0]["content"].clone();
    store.set_page_task_date(id, 0, "pay rent", Some("2026-12-30")).unwrap();
    assert_eq!(inline_of(&store), json!([text("pay "), marked("rent", "bold"), text(" @2026-12-30")]));
    store.set_page_task_date(id, 0, "pay rent @2026-12-30", Some("2027-01-02")).unwrap();
    assert_eq!(inline_of(&store), json!([text("pay "), marked("rent", "bold"), text(" @2027-01-02")]));
    store.set_page_task_date(id, 0, "pay rent @2027-01-02", None).unwrap();
    assert_eq!(inline_of(&store), json!([text("pay "), marked("rent", "bold")]));
}

#[test]
fn removing_a_date_tidies_the_space() {
    let cases = [("a @2026-12-30 b", "a b"), ("@2026-12-30 b", "b"), ("a @2026-12-30", "a"), ("(@2026-12-30)", "()"), ("@2026-12-30", "")];
    for (before, after) in cases {
        let (store, id) = store_with(vec![list(vec![task(before)])]);
        store.set_page_task_date(id, 0, before, None).unwrap();
        assert_eq!(store.list_page_tasks(None).unwrap()[0].text, after, "{before}");
    }
}

#[test]
fn a_date_split_over_marks_is_replaced_as_one() {
    let inline = vec![marked("x @2026-", "bold"), text("12-30 y")];
    let (store, id) = store_with(vec![list(vec![item(false, vec![paragraph(inline)])])]);
    store.set_page_task_date(id, 0, "x @2026-12-30 y", Some("2027-05-06")).unwrap();
    assert_eq!(store.list_page_tasks(None).unwrap()[0].text, "x @2027-05-06 y");
}

#[test]
fn an_empty_task_gets_a_date_and_bad_dates_are_refused() {
    let (store, id) = store_with(vec![list(vec![item(false, vec![block("paragraph", vec![])])])]);
    assert!(store.set_page_task_date(id, 0, "", Some("2026-02-31")).is_err());
    assert!(store.set_page_task_date(id, 0, "", Some("<b>")).is_err());
    store.set_page_task_date(id, 0, "", Some("2026-12-30")).unwrap();
    assert_eq!(store.list_page_tasks(None).unwrap()[0].text, "@2026-12-30");
}

#[test]
fn two_writers_do_not_lose_each_others_ticks() {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("folio.db");
    let store = Store::open(&path).unwrap();
    let items = (0..40).map(|number| task(&format!("t{number}"))).collect();
    let id = page_with(&store, "Shared", vec![list(items)]).id;
    thread::scope(|scope| {
        for start in [0, 1] {
            let path = &path;
            scope.spawn(move || {
                let writer = Store::open(path).unwrap();
                for number in (start..40).step_by(2) {
                    writer.set_page_task(id, number, &format!("t{number}"), true).unwrap();
                }
            });
        }
    });
    assert!(store.list_page_tasks(None).unwrap().iter().all(|entry| entry.done));
    std::fs::remove_dir_all(&dir).unwrap();
}

#[test]
fn a_date_added_after_code_ending_in_a_space_is_still_a_date() {
    let (store, id) = store_with(vec![list(vec![item(false, vec![paragraph(vec![marked("run ", "code")])])])]);
    store.set_page_task_date(id, 0, "run ", Some("2026-12-30")).unwrap();
    assert_eq!(store.list_page_tasks(None).unwrap()[0].date.as_deref(), Some("2026-12-30"));
}

#[test]
fn a_task_with_damaged_attributes_can_still_be_ticked() {
    let damaged = json!({ "type": "taskItem", "attrs": "x", "content": [paragraph(vec![text("a")])] });
    let (store, id) = store_with(vec![list(vec![damaged])]);
    store.set_page_task(id, 0, "a", true).unwrap();
    assert_eq!(saved(&store, id)["content"][0]["content"][0]["attrs"], json!({ "checked": true }));
}
