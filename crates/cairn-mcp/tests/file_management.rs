mod common;

use common::{Cairn, first_number};
use serde_json::json;

#[test]
fn duplicate_trash_list_and_restore_round_trip() {
    let mut cairn = Cairn::started();
    let space = cairn.home_space();
    let folder = first_number(&cairn.ok("create_folder", json!({"space_id": space, "title": "Work"})));
    let page = first_number(&cairn.ok("create_page", json!({"space_id": space, "parent_id": folder, "title": "Spec", "markdown": "Hello"})));

    let dup_out = cairn.ok("duplicate_node", json!({"node_id": folder}));
    assert!(dup_out.contains("Work (copy)"), "{dup_out}");
    let tree = cairn.ok("list_tree", json!({"space_id": space}));
    assert!(tree.contains("Work (copy)"), "{tree}");
    assert!(tree.matches("Spec").count() == 2, "{tree}");

    assert!(cairn.ok("list_trash", json!({"space_id": space})).contains("empty"));
    cairn.ok("trash_node", json!({"node_id": page}));
    let trash = cairn.ok("list_trash", json!({"space_id": space}));
    assert!(trash.contains(&format!("[page {page}] Spec")), "{trash}");

    let restored = cairn.ok("restore_node", json!({"node_id": page}));
    assert!(restored.contains(&format!("Restored page {page}")), "{restored}");
    assert!(cairn.ok("list_trash", json!({"space_id": space})).contains("empty"));
    assert!(cairn.refused("restore_node", json!({"node_id": page})).contains("not in the trash"));
}

#[test]
fn move_node_works_across_spaces_with_subtree() {
    let mut cairn = Cairn::started();
    let home = cairn.home_space();
    let work = cairn.store().create_space("Work", "💼").unwrap().id;
    let folder = first_number(&cairn.ok("create_folder", json!({"space_id": home, "title": "Archive"})));
    let child = first_number(&cairn.ok("create_page", json!({"space_id": home, "parent_id": folder, "title": "Note"})));

    let moved = cairn.ok("move_node", json!({"node_id": folder, "parent_id": null, "space_id": work}));
    assert!(moved.contains(&format!("to space {work}")), "{moved}");
    assert!(cairn.ok("list_tree", json!({"space_id": home})).contains("empty"));
    let work_tree = cairn.ok("list_tree", json!({"space_id": work}));
    assert!(work_tree.contains(&format!("[folder {folder}] Archive")), "{work_tree}");
    assert!(work_tree.contains(&format!("[page {child}] Note")), "{work_tree}");

    let inbox = first_number(&cairn.ok("create_folder", json!({"space_id": home, "title": "Inbox"})));
    cairn.ok("move_node", json!({"node_id": child, "parent_id": inbox}));
    let home_tree = cairn.ok("list_tree", json!({"space_id": home}));
    assert!(home_tree.contains(&format!("[page {child}] Note")), "{home_tree}");
    assert!(cairn.refused("move_node", json!({"node_id": child, "parent_id": inbox, "space_id": work})).contains("another space"));
}

#[test]
fn create_file_stays_limited_to_md_and_txt() {
    let mut cairn = Cairn::started();
    let space = cairn.home_space();
    assert!(cairn.ok("create_file", json!({"space_id": space, "name": "notes.md", "content": "hi"})).contains("Created file"));
    assert!(cairn.refused("create_file", json!({"space_id": space, "name": "script.py", "content": "x = 1"})).contains("not a text file"));
}
