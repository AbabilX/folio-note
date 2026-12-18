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
