mod common;

use common::{Folio, first_number};
use serde_json::json;

#[test]
fn list_spaces_shows_home() {
    let mut folio = Folio::started();
    let text = folio.ok("list_spaces", json!({}));
    assert!(text.contains("🏠 Home"), "{text}");
}

#[test]
fn folder_page_tree_search_move_rename() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let folder = first_number(&folio.ok("create_folder", json!({"space_id": space, "title": "Projects"})));
    let page_text = folio.ok("create_page", json!({"space_id": space, "parent_id": folder, "title": "Roadmap"}));
    let page = first_number(&page_text);

    let tree = folio.ok("list_tree", json!({"space_id": space}));
    assert_eq!(tree, format!("- [folder {folder}] Projects\n  - [page {page}] Roadmap"));

    let read = folio.ok("read_page", json!({"page_id": page}));
    assert!(read.starts_with(&format!("# Roadmap\npage {page} · 0 lines · revision ")), "{read}");

    let found = folio.ok("search", json!({"query": "roadm"}));
    assert!(found.contains(&format!("[page {page}] Roadmap")), "{found}");

    folio.ok("move_node", json!({"node_id": page, "parent_id": null, "index": 0}));
    let tree = folio.ok("list_tree", json!({"space_id": space}));
    assert_eq!(tree, format!("- [page {page}] Roadmap\n- [folder {folder}] Projects"));

    folio.ok("rename_node", json!({"node_id": page, "title": "Plan", "icon": "🗺"}));
    let tree = folio.ok("list_tree", json!({"space_id": space}));
    assert!(tree.starts_with(&format!("- [page {page}] 🗺 Plan")), "{tree}");

    folio.ok("rename_node", json!({"node_id": page, "title": "Plan 2"}));
    assert_eq!(folio.store().get_node(page).unwrap().icon, "🗺");
}

#[test]
fn ids_may_arrive_as_strings() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let folder = first_number(&folio.ok("create_folder", json!({"space_id": space.to_string(), "title": "A"})));
    folio.ok("list_tree", json!({"space_id": space.to_string()}));
    folio.ok("rename_node", json!({"node_id": folder.to_string(), "title": "B"}));
}

#[test]
fn every_write_is_logged() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let page = first_number(&folio.ok("create_page", json!({"space_id": space, "title": "Log me"})));
    folio.ok("rename_node", json!({"node_id": page, "title": "Logged"}));
    folio.ok("move_node", json!({"node_id": page, "parent_id": null, "index": 0}));
    let changes = folio.store().list_agent_changes(page).unwrap();
    let tools: Vec<&str> = changes.iter().map(|c| c.tool.as_str()).collect();
    assert_eq!(tools, vec!["move_node", "rename_node", "create_page"]);
    assert!(changes[1].before.contains("Log me") && changes[1].after.contains("Logged"));
}

#[test]
fn attach_file_saves_and_appends_a_block() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let page = first_number(&folio.ok("create_page", json!({"space_id": space, "title": "Files"})));
    let source = folio.data_dir.join("report.pdf");
    std::fs::write(&source, b"%PDF-1.4 test").unwrap();

    let text = folio.ok("attach_file", json!({"page_id": page, "path": source}));
    assert!(text.contains("report.pdf"), "{text}");

    let store = folio.store();
    let content: serde_json::Value = serde_json::from_str(&store.get_page(page).unwrap().content).unwrap();
    let block = &content["content"][0];
    assert_eq!(block["type"], "attachment");
    assert_eq!(block["attrs"]["name"], "report.pdf");
    assert_eq!(block["attrs"]["kind"], "pdf");
    assert_eq!(block["attrs"]["mime"], "application/pdf");
    let id = block["attrs"]["id"].as_str().unwrap();
    assert!(folio.data_dir.join("files").join(format!("{id}.pdf")).exists());
    assert_eq!(store.list_agent_changes(page).unwrap()[0].tool, "attach_file");
}

#[test]
fn creates_data_folder_and_files_folder() {
    let mut folio = Folio::started();
    folio.ok("list_spaces", json!({}));
    assert!(folio.data_dir.join("folio.db").exists());
    assert!(folio.data_dir.join("files").is_dir());
}
