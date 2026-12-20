mod common;

use common::{Folio, first_number};
use serde_json::json;

fn page(folio: &mut Folio, parent: Option<i64>, title: &str, markdown: &str) -> i64 {
    let space = folio.home_space();
    first_number(&folio.ok("create_page", json!({"space_id": space, "parent_id": parent, "title": title, "markdown": markdown})))
}

#[test]
fn list_tasks_shows_page_line_and_state() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let shop = page(&mut folio, None, "Shopping", "Intro\n\n- [ ] milk\n- [x] eggs");
    page(&mut folio, None, "Work", "- [ ] ship it");
    page(&mut folio, None, "Plain", "no tasks here");
    let open = folio.ok("list_tasks", json!({"space_id": space}));
    assert!(open.contains(&format!("[page {shop}] Shopping · line 3 · [ ] milk")), "{open}");
    assert!(open.contains("Work") && open.contains("ship it"), "{open}");
    assert!(!open.contains("eggs") && !open.contains("Plain"), "{open}");
    let done = folio.ok("list_tasks", json!({"space_id": space, "status": "done"}));
    assert!(done.contains("[x] eggs") && !done.contains("milk"), "{done}");
    let all = folio.ok("list_tasks", json!({"space_id": space, "status": "all"}));
    assert!(all.contains("milk") && all.contains("eggs"), "{all}");
}

#[test]
fn list_tasks_line_numbers_match_set_task() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let shop = page(&mut folio, None, "Shopping", "Intro\n\n- [ ] milk");
    folio.ok("set_task", json!({"page_id": shop, "line": 3, "checked": true}));
    assert!(folio.ok("list_tasks", json!({"space_id": space, "status": "done"})).contains("line 3"));
}

#[test]
fn list_tasks_can_stay_inside_a_folder_and_paginate() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let folder = first_number(&folio.ok("create_folder", json!({"space_id": space, "title": "Inbox"})));
    page(&mut folio, Some(folder), "In", "- [ ] a\n- [ ] b\n- [ ] c");
    page(&mut folio, None, "Out", "- [ ] outside");
    let inside = folio.ok("list_tasks", json!({"space_id": space, "parent_id": folder, "limit": 2}));
    assert!(inside.contains("3 open tasks") && inside.contains("showing 1-2"), "{inside}");
    assert!(!inside.contains("outside") && !inside.contains("] c"), "{inside}");
    let next = folio.ok("list_tasks", json!({"space_id": space, "parent_id": folder, "limit": 2, "offset": 2}));
    assert!(next.contains("] c") && next.contains("showing 3-3"), "{next}");
    assert!(folio.ok("list_tasks", json!({"space_id": space, "parent_id": folder, "offset": 50})).contains("past the last one"));
}

#[test]
fn list_tasks_checks_its_inputs_and_skips_trash() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let gone = page(&mut folio, None, "Gone", "- [ ] hidden");
    folio.ok("trash_node", json!({"node_id": gone}));
    assert!(folio.ok("list_tasks", json!({"space_id": space})).contains("No open tasks"));
    folio.refused("list_tasks", json!({"space_id": space, "status": "maybe"}));
    folio.refused("list_tasks", json!({"space_id": 9999}));
    folio.refused("list_tasks", json!({"space_id": space, "parent_id": 9999}));
    folio.refused("list_tasks", json!({}));
    let capped = folio.ok("list_tasks", json!({"space_id": space, "limit": 100000}));
    assert!(capped.len() < 5000);
}

#[test]
fn backlinks_find_pages_that_link_here() {
    let mut folio = Folio::started();
    let target = page(&mut folio, None, "Target", "hello");
    let linker = page(&mut folio, None, "Linker", &format!("See [Target](folio://page/{target}) now"));
    page(&mut folio, None, "Other", "[x](folio://page/9999) and plain text");
    page(&mut folio, None, "Lookalike", &format!("folio://page/{target}0 is another page"));
    let text = folio.ok("backlinks", json!({"page_id": target}));
    assert!(text.contains(&format!("[page {linker}] Linker")), "{text}");
    assert!(!text.contains("Other") && !text.contains("Lookalike"), "{text}");
    assert!(folio.ok("backlinks", json!({"page_id": linker})).contains("No page links"));
    folio.refused("backlinks", json!({"page_id": 9999}));
}

#[test]
fn backlinks_ignore_the_page_itself_and_trashed_pages() {
    let mut folio = Folio::started();
    let target = page(&mut folio, None, "Target", "x");
    folio.ok("update_page", json!({"page_id": target, "markdown": format!("[me](folio://page/{target})")}));
    let gone = page(&mut folio, None, "Gone", &format!("[t](folio://page/{target})"));
    folio.ok("trash_node", json!({"node_id": gone}));
    assert!(folio.ok("backlinks", json!({"page_id": target})).contains("No page links"));
}

#[test]
fn recent_pages_lists_newest_first_with_a_since_filter() {
    let mut folio = Folio::started();
    let old = page(&mut folio, None, "Old", "a");
    let fresh = page(&mut folio, None, "Fresh", "b");
    let space = folio.home_space();
    folio.ok("create_folder", json!({"space_id": space, "title": "Dir"}));
    let text = folio.ok("recent_pages", json!({}));
    assert!(text.contains(&format!("[page {old}]")) && text.contains(&format!("[page {fresh}]")), "{text}");
    assert!(!text.contains("Dir"), "{text}");
    assert!(text.contains("local time") && (text.contains("(UTC+") || text.contains("(UTC-")), "{text}");
    let today = chrono::Local::now().format("%Y-%m-%d").to_string();
    assert!(text.contains(&today), "{text}");
    assert!(folio.ok("recent_pages", json!({"since": "1h"})).contains("Fresh"));
    assert!(folio.ok("recent_pages", json!({"since": "2999-01-01"})).contains("Nothing changed"));
    assert!(folio.ok("recent_pages", json!({"since": "2000-01-01T00:00:00Z"})).contains("Old"));
    assert_eq!(folio.ok("recent_pages", json!({"limit": 1})).lines().filter(|l| l.contains("[page")).count(), 1);
}

#[test]
fn recent_pages_checks_its_inputs() {
    let mut folio = Folio::started();
    for bad in ["yesterday", "", "-5d", "99999999999d", "2024-13-40", "5x"] {
        folio.refused("recent_pages", json!({"since": bad}));
    }
    folio.refused("recent_pages", json!({"space_id": 9999}));
    folio.ok("recent_pages", json!({"limit": 100000}));
    folio.ok("recent_pages", json!({"limit": -3}));
}
