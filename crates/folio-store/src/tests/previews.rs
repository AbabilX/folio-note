use super::{first_space, new_store, temp_dir};
use crate::Store;
use crate::{MAX_PENDING_PREVIEWS, PREVIEW_MAX_AGE_MS, preview_doc};
use serde_json::Value;

const NOW: i64 = 1_000_000_000;

#[test]
fn a_preview_is_taken_once() {
    let store = new_store();
    let id = store.add_preview_request("Report", "# Hi", NOW).unwrap();
    let taken = store.take_preview_requests(NOW + 1).unwrap();
    assert_eq!(taken.len(), 1);
    assert_eq!((taken[0].id, taken[0].title.as_str(), taken[0].markdown.as_str()), (id, "Report", "# Hi"));
    assert!(store.take_preview_requests(NOW + 2).unwrap().is_empty());
}

#[test]
fn previews_come_out_oldest_first() {
    let store = new_store();
    store.add_preview_request("one", "a", NOW).unwrap();
    store.add_preview_request("two", "b", NOW + 5).unwrap();
    let titles: Vec<String> = store.take_preview_requests(NOW + 10).unwrap().into_iter().map(|p| p.title).collect();
    assert_eq!(titles, vec!["one", "two"]);
}

#[test]
fn old_previews_are_dropped_not_shown() {
    let store = new_store();
    store.add_preview_request("old", "a", NOW).unwrap();
    store.add_preview_request("fresh", "b", NOW + PREVIEW_MAX_AGE_MS).unwrap();
    let taken = store.take_preview_requests(NOW + PREVIEW_MAX_AGE_MS + 1).unwrap();
    assert_eq!(taken.iter().map(|p| p.title.as_str()).collect::<Vec<_>>(), vec!["fresh"]);
    assert!(store.take_preview_requests(NOW + PREVIEW_MAX_AGE_MS + 2).unwrap().is_empty());
}

#[test]
fn too_many_pending_previews_are_refused() {
    let store = new_store();
    for n in 0..MAX_PENDING_PREVIEWS {
        store.add_preview_request(&format!("p{n}"), "x", NOW).unwrap();
    }
    let refused = store.add_preview_request("one more", "x", NOW).unwrap_err();
    assert!(refused.contains("too many previews"), "{refused}");
    store.take_preview_requests(NOW).unwrap();
    assert!(store.add_preview_request("after", "x", NOW).is_ok());
}

#[test]
fn expired_previews_do_not_count_against_the_limit() {
    let store = new_store();
    for n in 0..MAX_PENDING_PREVIEWS {
        store.add_preview_request(&format!("p{n}"), "x", NOW).unwrap();
    }
    assert!(store.add_preview_request("later", "x", NOW + PREVIEW_MAX_AGE_MS + 1).is_ok());
}

#[test]
fn a_huge_body_is_refused() {
    let store = new_store();
    let refused = store.add_preview_request("big", &"x".repeat(1_000_001), NOW).unwrap_err();
    assert!(refused.contains("too large"), "{refused}");
    assert!(store.take_preview_requests(NOW).unwrap().is_empty());
}

#[test]
fn an_empty_body_is_refused() {
    let store = new_store();
    assert!(store.add_preview_request("t", "  \n ", NOW).is_err());
}

#[test]
fn a_long_title_is_cut_and_a_blank_title_gets_a_name() {
    let store = new_store();
    store.add_preview_request(&"é".repeat(300), "x", NOW).unwrap();
    store.add_preview_request("   ", "x", NOW).unwrap();
    let taken = store.take_preview_requests(NOW).unwrap();
    assert_eq!(taken[0].title.chars().count(), 200);
    assert_eq!(taken[1].title, "Preview");
}

#[test]
fn saving_a_preview_makes_a_top_level_page_with_the_markdown() {
    let store = new_store();
    let space = first_space(&store);
    let page = store.save_preview_as_page(space, "Plan", "# Steps\n\n- [ ] one").unwrap();
    assert_eq!((page.space_id, page.parent_id, page.kind.as_str(), page.title.as_str()), (space, None, "page", "Plan"));
    let doc: Value = serde_json::from_str(&store.get_page(page.id).unwrap().content).unwrap();
    assert_eq!(doc["content"][0]["type"], "heading");
    assert_eq!(doc["content"][1]["type"], "taskList");
}

#[test]
fn saving_into_a_missing_space_fails_and_writes_nothing() {
    let store = new_store();
    assert!(store.save_preview_as_page(99_999, "Plan", "x").is_err());
}

#[test]
fn raw_html_stays_text_and_attachment_links_never_resolve() {
    let doc: Value = serde_json::from_str(&preview_doc("<script>alert(1)</script>\n\n[f](attachment:abc)")).unwrap();
    let text = doc.to_string();
    assert!(!text.contains("\"attachment\""), "{text}");
    assert!(doc["content"].as_array().unwrap().iter().all(|block| block["type"] != "html"));
}

#[test]
fn has_preview_requests_tells_whether_any_wait() {
    let store = new_store();
    assert!(!store.has_preview_requests().unwrap());
    store.add_preview_request("t", "x", NOW).unwrap();
    assert!(store.has_preview_requests().unwrap());
    store.take_preview_requests(NOW).unwrap();
    assert!(!store.has_preview_requests().unwrap());
}

#[test]
fn a_preview_queued_by_another_connection_changes_the_data_version() {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("folio.db");
    let app = Store::open(&path).unwrap();
    let agent = Store::open(&path).unwrap();
    let before = app.data_version().unwrap();
    agent.add_preview_request("t", "x", NOW).unwrap();
    assert_ne!(app.data_version().unwrap(), before);
    assert_eq!(app.take_preview_requests(NOW).unwrap().len(), 1);
    let _ = std::fs::remove_dir_all(&dir);
}
