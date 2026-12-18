mod common;

use common::{Cairn, first_number};
use serde_json::json;

#[test]
fn unknown_ids_are_refused() {
    let mut cairn = Cairn::started();
    assert!(cairn.refused("read_page", json!({"page_id": 9999})).contains("not found"));
    assert!(cairn.refused("list_tree", json!({"space_id": 9999})).contains("not found"));
    assert!(cairn.refused("rename_node", json!({"node_id": 9999, "title": "x"})).contains("not found"));
    assert!(cairn.refused("move_node", json!({"node_id": 9999, "parent_id": null, "index": 0})).contains("not found"));
}

#[test]
fn wrong_argument_types_are_refused() {
    let mut cairn = Cairn::started();
    assert!(cairn.refused("read_page", json!({"page_id": "abc"})).contains("page_id"));
    assert!(cairn.refused("read_page", json!({})).contains("page_id"));
    assert!(cairn.refused("create_folder", json!({"space_id": 1})).contains("title"));
    assert!(cairn.refused("search", json!({"query": "  "})).contains("query"));
}

#[test]
fn a_folder_is_not_a_page() {
    let mut cairn = Cairn::started();
    let space = cairn.home_space();
    let folder = first_number(&cairn.ok("create_folder", json!({"space_id": space, "title": "F"})));
    assert!(cairn.refused("read_page", json!({"page_id": folder})).contains("not a page"));
    assert!(cairn.refused("update_page", json!({"page_id": folder, "markdown": "x"})).contains("not a page"));
}

#[test]
fn parent_in_another_space_is_refused() {
    let mut cairn = Cairn::started();
    let home = cairn.home_space();
    let work = cairn.store().create_space("Work", "").unwrap().id;
    let folder = first_number(&cairn.ok("create_folder", json!({"space_id": work, "title": "W"})));
    let text = cairn.refused("create_page", json!({"space_id": home, "parent_id": folder, "title": "P"}));
    assert!(text.contains("another space"), "{text}");
    assert!(cairn.ok("list_tree", json!({"space_id": home})).contains("empty"));
}

#[test]
fn moving_inside_itself_is_refused() {
    let mut cairn = Cairn::started();
    let space = cairn.home_space();
    let outer = first_number(&cairn.ok("create_folder", json!({"space_id": space, "title": "Outer"})));
    let inner = first_number(&cairn.ok("create_folder", json!({"space_id": space, "parent_id": outer, "title": "Inner"})));
    let text = cairn.refused("move_node", json!({"node_id": outer, "parent_id": inner, "index": 0}));
    assert!(text.contains("inside itself"), "{text}");
}

#[test]
fn attach_refuses_folders_and_missing_files() {
    let mut cairn = Cairn::started();
    let space = cairn.home_space();
    let page = first_number(&cairn.ok("create_page", json!({"space_id": space, "title": "P"})));
    let folder = cairn.data_dir.join("files");
    assert!(cairn.refused("attach_file", json!({"page_id": page, "path": folder})).contains("folder"));
    let missing = cairn.data_dir.join("nope.txt");
    assert!(cairn.refused("attach_file", json!({"page_id": page, "path": missing})).contains("no file"));
    let source = cairn.data_dir.join("a.txt");
    std::fs::write(&source, b"a").unwrap();
    assert!(cairn.refused("attach_file", json!({"page_id": 9999, "path": source})).contains("not found"));
    assert!(cairn.store().list_agent_changes(page).unwrap().len() == 1);
}

#[test]
fn search_in_unknown_space_is_refused() {
    let mut cairn = Cairn::started();
    assert!(cairn.refused("search", json!({"query": "x", "space_id": 777})).contains("not found"));
}

#[test]
fn trashed_items_are_hidden_from_agents() {
    let mut cairn = Cairn::started();
    let space = cairn.home_space();
    let page = first_number(&cairn.ok("create_page", json!({"space_id": space, "title": "Hidden plan"})));
    cairn.store().trash_node(page).unwrap();
    assert!(!cairn.ok("list_tree", json!({"space_id": space})).contains("Hidden plan"));
    assert!(!cairn.ok("search", json!({"query": "hidden"})).contains("Hidden plan"));
    assert!(cairn.refused("read_page", json!({"page_id": page})).contains("not found"));
    assert!(cairn.refused("update_page", json!({"page_id": page, "markdown": "x"})).contains("not found"));
}

#[test]
fn nesting_past_eight_levels_is_refused() {
    let mut cairn = Cairn::started();
    let space = cairn.home_space();
    let mut parent = serde_json::Value::Null;
    for level in 0..8 {
        let text = cairn.ok("create_page", json!({"space_id": space, "parent_id": parent, "title": format!("L{level}")}));
        parent = json!(first_number(&text));
    }
    let refusal = cairn.refused("create_page", json!({"space_id": space, "parent_id": parent, "title": "Too deep"}));
    assert!(refusal.contains("8 levels deep"), "{refusal}");
}

#[test]
fn a_locked_page_refuses_every_agent_write() {
    let mut cairn = Cairn::started();
    let space = cairn.home_space();
    let page = first_number(&cairn.ok("create_page", json!({"space_id": space, "title": "Signed", "markdown": "Final text"})));
    cairn.store().set_locked(page, true).unwrap();
    let locked = "This page is locked in Folio Note";
    assert!(cairn.refused("update_page", json!({"page_id": page, "markdown": "x"})).contains(locked));
    assert!(cairn.refused("append_to_page", json!({"page_id": page, "markdown": "x"})).contains(locked));
    assert!(cairn.refused("edit_page", json!({"page_id": page, "find": "Final", "replace": "Draft"})).contains(locked));
    assert!(cairn.refused("attach_file", json!({"page_id": page, "path": "/etc/hosts"})).contains(locked));
    assert!(cairn.refused("rename_node", json!({"node_id": page, "title": "x"})).contains(locked));
    assert!(cairn.refused("move_node", json!({"node_id": page, "parent_id": null, "index": 0})).contains(locked));
    assert!(cairn.ok("read_page", json!({"page_id": page})).ends_with("     1\tFinal text\n"));
}

#[test]
fn an_agent_write_leaves_versions_to_go_back_to() {
    let mut cairn = Cairn::started();
    let space = cairn.home_space();
    let page = first_number(&cairn.ok("create_page", json!({"space_id": space, "title": "Notes", "markdown": "Mine"})));
    cairn.ok("update_page", json!({"page_id": page, "markdown": "Agent rewrite"}));
    let sources: Vec<String> = cairn.store().list_versions(page).unwrap().into_iter().map(|version| version.source).collect();
    assert_eq!(sources, vec!["agent", "agent"]);
}

#[test]
fn gallery_icons_must_come_from_the_list() {
    let mut cairn = Cairn::started();
    let space = cairn.home_space();
    let page = first_number(&cairn.ok("create_page", json!({"space_id": space, "title": "P"})));
    assert!(cairn.refused("rename_node", json!({"node_id": page, "title": "P", "icon": "hi:Nope:blue"})).contains("gallery"));
    cairn.ok("rename_node", json!({"node_id": page, "title": "P", "icon": "hi:Rocket01:blue"}));
}
