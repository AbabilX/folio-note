mod common;

use common::{Folio, first_number};
use serde_json::{Value, json};

fn new_page(folio: &mut Folio, title: &str) -> i64 {
    let space = folio.home_space();
    first_number(&folio.ok("create_page", json!({"space_id": space, "title": title, "markdown": "body"})))
}

fn set(folio: &mut Folio, page: i64, mut fields: Value) -> String {
    fields["page_id"] = json!(page);
    folio.ok("set_properties", fields)
}

fn read(folio: &mut Folio, page: i64) -> String {
    folio.ok("read_page", json!({"page_id": page}))
}

#[test]
fn set_properties_shows_on_read_page_below_the_header() {
    let mut folio = Folio::started();
    let page = new_page(&mut folio, "Plan");
    let reply = set(&mut folio, page, json!({"tags": ["#Work", "home"], "status": "doing", "date": "2026-12-20", "url": "https://example.com/a"}));
    let shown = "properties: tags: Work, home · status: doing · date: 2026-12-20 · url: https://example.com/a";
    assert!(reply.contains(&format!("page {page} \"Plan\"")), "{reply}");
    assert!(reply.contains(shown), "{reply}");
    let text = read(&mut folio, page);
    let lines: Vec<&str> = text.lines().collect();
    assert!(lines[1].starts_with(&format!("page {page} · lines 1-1 of 1")), "{text}");
    assert_eq!(lines[2], shown);
    assert!(lines[3].ends_with("\tbody"), "{text}");
}

#[test]
fn read_page_is_unchanged_without_properties() {
    let mut folio = Folio::started();
    let page = new_page(&mut folio, "Plan");
    let before = read(&mut folio, page);
    assert!(!before.contains("properties:"), "{before}");
    set(&mut folio, page, json!({"status": "todo"}));
    set(&mut folio, page, json!({"status": ""}));
    assert_eq!(read(&mut folio, page), before);
}

#[test]
fn a_change_is_partial_and_null_or_empty_clears() {
    let mut folio = Folio::started();
    let page = new_page(&mut folio, "Plan");
    set(&mut folio, page, json!({"tags": ["a"], "status": "done", "date": "2026-01-02", "url": "http://x.org"}));
    set(&mut folio, page, json!({"status": "todo"}));
    assert!(read(&mut folio, page).contains("properties: tags: a · status: todo · date: 2026-01-02 · url: http://x.org"));
    set(&mut folio, page, json!({"tags": [], "date": null, "url": ""}));
    assert!(read(&mut folio, page).contains("\nproperties: status: todo\n"));
}

#[test]
fn set_properties_needs_a_field_and_the_right_types() {
    let mut folio = Folio::started();
    let page = new_page(&mut folio, "Plan");
    for empty in [json!({"page_id": page}), json!({"page_id": page, "priority": "high"})] {
        let refusal = folio.refused("set_properties", empty);
        assert!(refusal.contains("at least one of tags, status, date or url"), "{refusal}");
    }
    assert!(folio.refused("set_properties", json!({"status": "todo"})).contains("page_id"));
    let refusal = folio.refused("set_properties", json!({"page_id": page, "tags": "work"}));
    assert!(refusal.contains("tags must be a list of strings"), "{refusal}");
    folio.refused("set_properties", json!({"page_id": page, "tags": [1]}));
    assert!(folio.refused("set_properties", json!({"page_id": page, "status": 1})).contains("status must be a string"));
    for (key, bad) in [("status", "later"), ("date", "20-12-2026"), ("date", "2026-02-30"), ("url", "javascript:alert(1)"), ("url", "file:///etc/passwd")] {
        folio.refused("set_properties", json!({"page_id": page, key: bad}));
    }
    folio.refused("set_properties", json!({"page_id": page, "status": "todo", "tags": ["a,b"]}));
    assert!(!read(&mut folio, page).contains("properties:"));
}

#[test]
fn set_properties_refuses_locked_pages_folders_files_and_trash() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let page = new_page(&mut folio, "Plan");
    let folder = first_number(&folio.ok("create_folder", json!({"space_id": space, "title": "F"})));
    let file = first_number(&folio.ok("create_file", json!({"space_id": space, "name": "a.md", "content": "x"})));
    let change = |id: i64| json!({"page_id": id, "status": "todo"});
    assert!(folio.refused("set_properties", change(folder)).contains("only a page"));
    assert!(folio.refused("set_properties", change(file)).contains("only a page"));
    assert!(folio.refused("set_properties", change(9999)).contains("not found"));
    folio.store().set_locked(page, true).unwrap();
    assert!(folio.refused("set_properties", change(page)).contains("locked"));
    let trashed = new_page(&mut folio, "Old");
    folio.ok("trash_node", json!({"node_id": trashed}));
    assert!(folio.refused("set_properties", change(trashed)).contains("not found"));
}

#[test]
fn set_properties_is_kept_in_the_change_history() {
    let mut folio = Folio::started();
    let page = new_page(&mut folio, "Plan");
    set(&mut folio, page, json!({"status": "todo"}));
    assert!(set(&mut folio, page, json!({"status": "todo"})).starts_with("No change"));
    let changes = folio.store().list_agent_changes(page).unwrap();
    let ours: Vec<_> = changes.iter().filter(|change| change.tool == "set_properties").collect();
    assert_eq!(ours.len(), 1);
    assert!(ours[0].before.contains(r#""status":"""#), "{}", ours[0].before);
    assert!(ours[0].after.contains(r#""status":"todo""#), "{}", ours[0].after);
}

#[test]
fn list_tags_counts_live_pages_most_used_first() {
    let mut folio = Folio::started();
    assert_eq!(folio.ok("list_tags", json!({})), "No tags yet.");
    let space = folio.home_space();
    let first = new_page(&mut folio, "One");
    let second = new_page(&mut folio, "Two");
    set(&mut folio, first, json!({"tags": ["zeta", "alpha"]}));
    set(&mut folio, second, json!({"tags": ["Zeta"]}));
    let text = folio.ok("list_tags", json!({}));
    assert_eq!(text, "2 tags, most used first:\n- zeta · 2 pages\n- alpha · 1 page");
    assert_eq!(folio.ok("list_tags", json!({"space_id": space})), text);
    let other = first_number(&folio.ok("create_space", json!({"name": "Work"})));
    assert_eq!(folio.ok("list_tags", json!({"space_id": other})), "No tags yet.");
    assert!(folio.refused("list_tags", json!({"space_id": 9999})).contains("space not found"));
}

#[test]
fn find_pages_filters_by_tag_status_and_space() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let first = new_page(&mut folio, "One");
    let second = new_page(&mut folio, "Two");
    set(&mut folio, first, json!({"tags": ["Work"], "status": "todo"}));
    set(&mut folio, second, json!({"tags": ["work"], "status": "done"}));
    let found = folio.ok("find_pages", json!({"tag": "#WORK"}));
    assert_eq!(found.lines().count(), 3, "{found}");
    assert!(found.lines().nth(1).unwrap().starts_with(&format!("- [page {second}] Two (space {space}) · ")), "{found}");
    let found = folio.ok("find_pages", json!({"tag": "work", "status": "todo", "space_id": space}));
    assert!(found.contains("One") && !found.contains("Two"), "{found}");
    let found = folio.ok("find_pages", json!({"limit": 1}));
    assert_eq!(found.lines().count(), 2, "{found}");
    assert!(found.contains("limit of 1"), "{found}");
    assert_eq!(folio.ok("find_pages", json!({"tag": "none"})), "No pages match.");
    folio.refused("find_pages", json!({"status": "later"}));
    folio.refused("find_pages", json!({"space_id": 9999}));
}

#[test]
fn property_tools_run_in_a_batch() {
    let mut folio = Folio::started();
    let page = new_page(&mut folio, "Plan");
    let text = folio.ok("batch", json!({"calls": [
        {"tool": "set_properties", "arguments": {"page_id": page, "tags": ["a"]}},
        {"tool": "list_tags"},
        {"tool": "find_pages", "arguments": {"tag": "a"}},
    ]}));
    assert!(text.contains("### 3. find_pages") && text.contains("Plan"), "{text}");
}

#[test]
fn schemas_say_the_exact_formats() {
    let mut folio = Folio::started();
    let reply = folio.request("tools/list", json!({}));
    let tools = reply["result"]["tools"].as_array().unwrap();
    let tool = |name: &str| tools.iter().find(|tool| tool["name"] == name).unwrap();
    let change = tool("set_properties").to_string();
    for word in ["todo", "doing", "done", "YYYY-MM-DD", "http", "at most 20", "locked"] {
        assert!(change.contains(word), "{word}");
    }
    assert_eq!(tool("set_properties")["inputSchema"]["required"], json!(["page_id"]));
    assert_eq!(tool("set_properties")["annotations"]["readOnlyHint"], false);
    assert_eq!(tool("list_tags")["annotations"]["readOnlyHint"], true);
    assert_eq!(tool("find_pages")["annotations"]["readOnlyHint"], true);
}
