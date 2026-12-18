mod common;

use common::{Folio, first_number};
use serde_json::json;

#[test]
fn unknown_ids_are_refused() {
    let mut folio = Folio::started();
    assert!(folio.refused("read_page", json!({"page_id": 9999})).contains("not found"));
    assert!(folio.refused("list_tree", json!({"space_id": 9999})).contains("not found"));
    assert!(folio.refused("rename_node", json!({"node_id": 9999, "title": "x"})).contains("not found"));
    assert!(folio.refused("move_node", json!({"node_id": 9999, "parent_id": null, "index": 0})).contains("not found"));
}

#[test]
fn wrong_argument_types_are_refused() {
    let mut folio = Folio::started();
    assert!(folio.refused("read_page", json!({"page_id": "abc"})).contains("page_id"));
    assert!(folio.refused("read_page", json!({})).contains("page_id"));
    assert!(folio.refused("create_folder", json!({"space_id": 1})).contains("title"));
    assert!(folio.refused("search", json!({"query": "  "})).contains("query"));
}

#[test]
fn a_folder_is_not_a_page() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let folder = first_number(&folio.ok("create_folder", json!({"space_id": space, "title": "F"})));
    assert!(folio.refused("read_page", json!({"page_id": folder})).contains("not a page"));
    assert!(folio.refused("update_page", json!({"page_id": folder, "markdown": "x"})).contains("not a page"));
}

#[test]
fn parent_in_another_space_is_refused() {
    let mut folio = Folio::started();
    let home = folio.home_space();
    let work = folio.store().create_space("Work", "").unwrap().id;
    let folder = first_number(&folio.ok("create_folder", json!({"space_id": work, "title": "W"})));
    let text = folio.refused("create_page", json!({"space_id": home, "parent_id": folder, "title": "P"}));
    assert!(text.contains("another space"), "{text}");
    assert!(folio.ok("list_tree", json!({"space_id": home})).contains("empty"));
}

#[test]
fn moving_inside_itself_is_refused() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let outer = first_number(&folio.ok("create_folder", json!({"space_id": space, "title": "Outer"})));
    let inner = first_number(&folio.ok("create_folder", json!({"space_id": space, "parent_id": outer, "title": "Inner"})));
    let text = folio.refused("move_node", json!({"node_id": outer, "parent_id": inner, "index": 0}));
    assert!(text.contains("inside itself"), "{text}");
}

#[test]
fn attach_refuses_folders_and_missing_files() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let page = first_number(&folio.ok("create_page", json!({"space_id": space, "title": "P"})));
    let folder = folio.data_dir.join("files");
    assert!(folio.refused("attach_file", json!({"page_id": page, "path": folder})).contains("folder"));
    let missing = folio.data_dir.join("nope.txt");
    assert!(folio.refused("attach_file", json!({"page_id": page, "path": missing})).contains("no file"));
    let source = folio.data_dir.join("a.txt");
    std::fs::write(&source, b"a").unwrap();
    assert!(folio.refused("attach_file", json!({"page_id": 9999, "path": source})).contains("not found"));
    assert!(folio.store().list_agent_changes(page).unwrap().len() == 1);
}

#[test]
fn search_in_unknown_space_is_refused() {
    let mut folio = Folio::started();
    assert!(folio.refused("search", json!({"query": "x", "space_id": 777})).contains("not found"));
}

#[test]
fn trashed_items_are_hidden_from_agents() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let page = first_number(&folio.ok("create_page", json!({"space_id": space, "title": "Hidden plan"})));
    folio.store().trash_node(page).unwrap();
    assert!(!folio.ok("list_tree", json!({"space_id": space})).contains("Hidden plan"));
    assert!(!folio.ok("search", json!({"query": "hidden"})).contains("Hidden plan"));
    assert!(folio.refused("read_page", json!({"page_id": page})).contains("not found"));
    assert!(folio.refused("update_page", json!({"page_id": page, "markdown": "x"})).contains("not found"));
}

#[test]
fn nesting_past_eight_levels_is_refused() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let mut parent = serde_json::Value::Null;
    for level in 0..8 {
        let text = folio.ok("create_page", json!({"space_id": space, "parent_id": parent, "title": format!("L{level}")}));
        parent = json!(first_number(&text));
    }
    let refusal = folio.refused("create_page", json!({"space_id": space, "parent_id": parent, "title": "Too deep"}));
    assert!(refusal.contains("8 levels deep"), "{refusal}");
}

#[test]
fn a_locked_page_refuses_every_agent_write() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let page = first_number(&folio.ok("create_page", json!({"space_id": space, "title": "Signed", "markdown": "Final text"})));
    folio.store().set_locked(page, true).unwrap();
    let locked = "This page is locked in Folio Note";
    assert!(folio.refused("update_page", json!({"page_id": page, "markdown": "x"})).contains(locked));
    assert!(folio.refused("append_to_page", json!({"page_id": page, "markdown": "x"})).contains(locked));
    assert!(folio.refused("edit_page", json!({"page_id": page, "find": "Final", "replace": "Draft"})).contains(locked));
    assert!(folio.refused("attach_file", json!({"page_id": page, "path": "/etc/hosts"})).contains(locked));
    assert!(folio.refused("rename_node", json!({"node_id": page, "title": "x"})).contains(locked));
    assert!(folio.refused("move_node", json!({"node_id": page, "parent_id": null, "index": 0})).contains(locked));
    assert!(folio.ok("read_page", json!({"page_id": page})).ends_with("     1\tFinal text\n"));
}

#[test]
fn an_agent_write_leaves_versions_to_go_back_to() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let page = first_number(&folio.ok("create_page", json!({"space_id": space, "title": "Notes", "markdown": "Mine"})));
    folio.ok("update_page", json!({"page_id": page, "markdown": "Agent rewrite"}));
    let sources: Vec<String> = folio.store().list_versions(page).unwrap().into_iter().map(|version| version.source).collect();
    assert_eq!(sources, vec!["agent", "agent"]);
}

#[test]
fn gallery_icons_must_come_from_the_list() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let page = first_number(&folio.ok("create_page", json!({"space_id": space, "title": "P"})));
    assert!(folio.refused("rename_node", json!({"node_id": page, "title": "P", "icon": "hi:Nope:blue"})).contains("gallery"));
    folio.ok("rename_node", json!({"node_id": page, "title": "P", "icon": "hi:Rocket01:blue"}));
}
