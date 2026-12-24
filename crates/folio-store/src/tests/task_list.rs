use super::task_docs::*;
use super::{first_space, new_store};
use crate::PropertiesChange;
use serde_json::json;

#[test]
fn nested_and_boxed_tasks_are_listed_in_document_order() {
    let nested = item(false, vec![paragraph(vec![text("parent")]), list(vec![task("child")])]);
    let toggle = block("details", vec![block("detailsContent", vec![list(vec![task("toggle")])])]);
    let columns = block("columns", vec![block("column", vec![list(vec![task("column")])])]);
    let (store, _) = store_with(vec![
        list(vec![nested, task("sibling")]),
        toggle,
        block("callout", vec![list(vec![task("callout")])]),
        columns,
        block("blockquote", vec![list(vec![item(true, vec![paragraph(vec![text("quote")])])])]),
    ]);
    let entries = store.list_page_tasks(None).unwrap();
    assert_eq!(texts(&entries), ["parent", "child", "sibling", "toggle", "callout", "column", "quote"]);
    let indexes: Vec<_> = entries.iter().map(|entry| entry.index.unwrap()).collect();
    assert_eq!(indexes, [0, 1, 2, 3, 4, 5, 6]);
    assert!(entries[6].done && !entries[0].done);
}

#[test]
fn text_keeps_bangla_links_and_bold_and_reads_the_first_date() {
    let inline = vec![text("বিল "), marked("দিন", "bold"), text(" "), marked("here", "link"), text(" @2026-12-30 @2027-01-01")];
    let (store, _) = store_with(vec![list(vec![item(false, vec![paragraph(inline)])])]);
    let entry = store.list_page_tasks(None).unwrap().remove(0);
    assert_eq!(entry.text, "বিল দিন here @2026-12-30 @2027-01-01");
    assert_eq!(entry.date.as_deref(), Some("2026-12-30"));
}

#[test]
fn only_real_dates_at_word_edges_count() {
    let plain = ["@2026-02-31", "a@2026-01-01", "বই@2026-01-01", "@2026-01-011", "@2026-01-01x", "@2026-01-01-05", "@1800-01-01", "@@2026-01-01"];
    let mut items: Vec<_> = plain.iter().map(|value| task(value)).collect();
    items.push(item(false, vec![paragraph(vec![marked("@2026-01-01", "code"), marked(" @2026-01-02", "link")])]));
    items.push(item(false, vec![paragraph(vec![marked("@2026-", "bold"), text("12-30.")])]));
    items.push(task("(@2026-02-31) then (@2027-01-02), ok"));
    let (store, _) = store_with(vec![list(items)]);
    let dates: Vec<_> = store.list_page_tasks(None).unwrap().into_iter().map(|entry| entry.date).collect();
    assert!(dates[..9].iter().all(Option::is_none), "{dates:?}");
    assert_eq!(dates[9].as_deref(), Some("2026-12-30"));
    assert_eq!(dates[10].as_deref(), Some("2027-01-02"));
}

#[test]
fn pages_with_a_status_are_listed_without_an_index() {
    let (store, id) = store_with(vec![list(vec![task("inside")])]);
    let change = PropertiesChange { status: Some("done".into()), date: Some("2026-12-30".into()), ..Default::default() };
    store.set_page_properties(id, &change).unwrap();
    let entries = store.list_page_tasks(None).unwrap();
    assert_eq!(texts(&entries), ["Home", "inside"]);
    assert_eq!((entries[0].index, entries[0].done, entries[0].date.as_deref()), (None, true, Some("2026-12-30")));
}

#[test]
fn trashed_pages_other_spaces_and_unreadable_bodies_are_left_out() {
    let store = new_store();
    let gone = page_with(&store, "Gone", vec![list(vec![task("gone")])]);
    store.trash_node(gone.id).unwrap();
    let broken = page_with(&store, "Broken", vec![]);
    store.save_page(broken.id, "taskItem but not json").unwrap();
    page_with(&store, "Kept", vec![list(vec![task("kept")])]);
    let other = store.create_space("Work", "").unwrap();
    let there = store.create_node(other.id, None, "page", "There", None).unwrap();
    store.save_page(there.id, &doc(vec![list(vec![task("there")])])).unwrap();
    assert_eq!(texts(&store.list_page_tasks(Some(first_space(&store))).unwrap()), ["kept"]);
    assert_eq!(texts(&store.list_page_tasks(Some(other.id)).unwrap()), ["there"]);
    assert_eq!(texts(&store.list_page_tasks(None).unwrap()), ["kept", "there"]);
}

#[test]
fn the_list_stops_at_5000_and_keeps_open_tasks() {
    let done: Vec<_> = (0..5000).map(|_| item(true, vec![paragraph(vec![text("old")])])).collect();
    let (store, _) = store_with(vec![list(done), list(vec![task("still open")])]);
    let entries = store.list_page_tasks(None).unwrap();
    assert_eq!(entries.len(), 5000);
    assert_eq!(entries[0].text, "still open");
}

#[test]
fn an_entry_serializes_as_the_frontend_type() {
    let (store, _) = store_with(vec![list(vec![task("a")])]);
    let entry = serde_json::to_value(store.list_page_tasks(None).unwrap().remove(0)).unwrap();
    assert_eq!(entry["index"], json!(0));
    assert_eq!(entry["date"], json!(null));
    assert_eq!(entry["page"]["title"], json!("Home"));
}

#[test]
fn templates_and_pages_below_them_are_left_out() {
    let store = new_store();
    let space = first_space(&store);
    let template = page_with(&store, "Template", vec![list(vec![task("template")])]);
    let child = store.create_node(space, Some(template.id), "page", "Child", None).unwrap();
    let grandchild = store.create_node(space, Some(child.id), "page", "Grandchild", None).unwrap();
    store.save_page(grandchild.id, &doc(vec![list(vec![task("deep")])])).unwrap();
    let status = PropertiesChange { status: Some("todo".into()), ..Default::default() };
    store.set_page_properties(child.id, &status).unwrap();
    page_with(&store, "Kept", vec![list(vec![task("kept")])]);
    store.set_template(template.id, true).unwrap();
    assert_eq!(texts(&store.list_page_tasks(None).unwrap()), ["kept"]);
    assert_eq!(texts(&store.list_page_tasks(Some(space)).unwrap()), ["kept"]);
    store.set_template(template.id, false).unwrap();
    assert_eq!(store.list_page_tasks(None).unwrap().len(), 4);
}
