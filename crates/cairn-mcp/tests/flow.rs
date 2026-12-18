mod common;

use common::{Cairn, first_number};
use serde_json::json;

#[test]
fn list_spaces_shows_home() {
    let mut cairn = Cairn::started();
    let text = cairn.ok("list_spaces", json!({}));
    assert!(text.contains("🏠 Home"), "{text}");
}

#[test]
fn folder_page_tree_search_move_rename() {
    let mut cairn = Cairn::started();
    let space = cairn.home_space();
    let folder = first_number(&cairn.ok("create_folder", json!({"space_id": space, "title": "Projects"})));
    let page_text = cairn.ok("create_page", json!({"space_id": space, "parent_id": folder, "title": "Roadmap"}));
    let page = first_number(&page_text);

    let tree = cairn.ok("list_tree", json!({"space_id": space}));
    assert_eq!(tree, format!("- [folder {folder}] Projects\n  - [page {page}] Roadmap"));

    let read = cairn.ok("read_page", json!({"page_id": page}));
    assert!(read.starts_with(&format!("# Roadmap\npage {page} · 0 lines · revision ")), "{read}");

    let found = cairn.ok("search", json!({"query": "roadm"}));
    assert!(found.contains(&format!("[page {page}] Roadmap")), "{found}");

    cairn.ok("move_node", json!({"node_id": page, "parent_id": null, "index": 0}));
    let tree = cairn.ok("list_tree", json!({"space_id": space}));
    assert_eq!(tree, format!("- [page {page}] Roadmap\n- [folder {folder}] Projects"));

    cairn.ok("rename_node", json!({"node_id": page, "title": "Plan", "icon": "🗺"}));
    let tree = cairn.ok("list_tree", json!({"space_id": space}));
    assert!(tree.starts_with(&format!("- [page {page}] 🗺 Plan")), "{tree}");

    cairn.ok("rename_node", json!({"node_id": page, "title": "Plan 2"}));
    assert_eq!(cairn.store().get_node(page).unwrap().icon, "🗺");
}

#[test]
fn ids_may_arrive_as_strings() {
    let mut cairn = Cairn::started();
    let space = cairn.home_space();
    let folder = first_number(&cairn.ok("create_folder", json!({"space_id": space.to_string(), "title": "A"})));
    cairn.ok("list_tree", json!({"space_id": space.to_string()}));
    cairn.ok("rename_node", json!({"node_id": folder.to_string(), "title": "B"}));
}

#[test]
fn every_write_is_logged() {
    let mut cairn = Cairn::started();
    let space = cairn.home_space();
    let page = first_number(&cairn.ok("create_page", json!({"space_id": space, "title": "Log me"})));
    cairn.ok("rename_node", json!({"node_id": page, "title": "Logged"}));
    cairn.ok("move_node", json!({"node_id": page, "parent_id": null, "index": 0}));
    let changes = cairn.store().list_agent_changes(page).unwrap();
    let tools: Vec<&str> = changes.iter().map(|c| c.tool.as_str()).collect();
    assert_eq!(tools, vec!["move_node", "rename_node", "create_page"]);
    assert!(changes[1].before.contains("Log me") && changes[1].after.contains("Logged"));
}

#[test]
fn attach_file_saves_and_appends_a_block() {
    let mut cairn = Cairn::started();
    let space = cairn.home_space();
    let page = first_number(&cairn.ok("create_page", json!({"space_id": space, "title": "Files"})));
    let source = cairn.data_dir.join("report.pdf");
    std::fs::write(&source, b"%PDF-1.4 test").unwrap();

    let text = cairn.ok("attach_file", json!({"page_id": page, "path": source}));
    assert!(text.contains("report.pdf"), "{text}");

    let store = cairn.store();
    let content: serde_json::Value = serde_json::from_str(&store.get_page(page).unwrap().content).unwrap();
    let block = &content["content"][0];
    assert_eq!(block["type"], "attachment");
    assert_eq!(block["attrs"]["name"], "report.pdf");
    assert_eq!(block["attrs"]["kind"], "pdf");
    assert_eq!(block["attrs"]["mime"], "application/pdf");
    let id = block["attrs"]["id"].as_str().unwrap();
    assert!(cairn.data_dir.join("files").join(format!("{id}.pdf")).exists());
    assert_eq!(store.list_agent_changes(page).unwrap()[0].tool, "attach_file");
}

#[test]
fn creates_data_folder_and_files_folder() {
    let mut cairn = Cairn::started();
    cairn.ok("list_spaces", json!({}));
    assert!(cairn.data_dir.join("cairn.db").exists());
    assert!(cairn.data_dir.join("files").is_dir());
}
