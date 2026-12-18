mod common;

use common::{Folio, first_number};
use serde_json::json;
use std::path::PathBuf;

fn fixtures_folder() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../folio-markdown/fixtures")
}

fn editor_fixtures_without_attachments() -> Vec<(String, String)> {
    let mut found: Vec<(String, String)> = std::fs::read_dir(fixtures_folder())
        .unwrap()
        .filter_map(|entry| entry.ok())
        .map(|entry| entry.path())
        .filter(|path| path.extension().is_some_and(|extension| extension == "json"))
        .map(|path| (path.file_name().unwrap().to_string_lossy().into_owned(), std::fs::read_to_string(&path).unwrap()))
        .filter(|(_, content)| !content.contains("\"attachment\""))
        .collect();
    found.sort();
    found
}

fn body_markdown(folio: &mut Folio, page: i64) -> String {
    let shown = folio.ok("read_page", json!({"page_id": page, "numbered": false}));
    shown.split_once("\n\n").map(|(_, body)| body.trim_end_matches('\n').to_string()).unwrap_or_default()
}

fn write_back_unchanged(folio: &mut Folio, page: i64) {
    let markdown = body_markdown(folio, page);
    if !markdown.is_empty() {
        folio.ok("update_page", json!({"page_id": page, "markdown": markdown}));
    }
}

#[test]
fn writing_back_what_was_read_keeps_an_editor_page_byte_for_byte() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    for (name, editor_json) in editor_fixtures_without_attachments() {
        let page = first_number(&folio.ok("create_page", json!({"space_id": space, "title": name})));
        folio.store().save_page(page, editor_json.trim()).unwrap();
        let changes_before = folio.store().list_agent_changes(page).unwrap().len();
        write_back_unchanged(&mut folio, page);
        assert_eq!(folio.store().get_page(page).unwrap().content, editor_json.trim(), "fixture {name}");
        assert_eq!(folio.store().list_agent_changes(page).unwrap().len(), changes_before, "fixture {name}");
    }
}

#[test]
fn writing_back_what_was_read_keeps_an_agent_page_byte_for_byte() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let markdown = std::fs::read_to_string(fixtures_folder().join("everything.md")).unwrap();
    let page = first_number(&folio.ok("create_page", json!({"space_id": space, "title": "All", "markdown": markdown})));
    let stored = folio.store().get_page(page).unwrap().content;
    write_back_unchanged(&mut folio, page);
    assert_eq!(folio.store().get_page(page).unwrap().content, stored);
}
