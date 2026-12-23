mod common;

use common::Folio;
use serde_json::json;

fn waiting(folio: &Folio) -> Vec<folio_store::PreviewRequest> {
    folio.store().take_preview_requests(folio_store::now_millis()).unwrap()
}

#[test]
fn show_preview_is_listed_with_title_and_markdown() {
    let mut folio = Folio::started();
    let reply = folio.request("tools/list", json!({}));
    let tool = reply["result"]["tools"].as_array().unwrap().iter().find(|tool| tool["name"] == "show_preview").cloned().expect("show_preview listed");
    assert_eq!(tool["inputSchema"]["required"], json!(["title", "markdown"]));
    assert!(tool["description"].as_str().unwrap().contains("Save"));
}

#[test]
fn show_preview_queues_the_content_for_the_app() {
    let mut folio = Folio::started();
    let said = folio.ok("show_preview", json!({"title": "Weekly report", "markdown": "# Done\n\n| a | b |\n| - | - |\n| 1 | 2 |"}));
    assert!(said.contains("Queued"), "{said}");
    let taken = waiting(&folio);
    assert_eq!(taken.len(), 1);
    assert_eq!(taken[0].title, "Weekly report");
    assert!(taken[0].markdown.starts_with("# Done"));
}

#[test]
fn show_preview_saves_nothing_as_a_page() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let before = folio.ok("list_tree", json!({"space_id": space}));
    folio.ok("show_preview", json!({"title": "Draft", "markdown": "hello"}));
    assert_eq!(folio.ok("list_tree", json!({"space_id": space})), before);
}

#[test]
fn show_preview_refuses_bad_input() {
    let mut folio = Folio::started();
    let missing = folio.refused("show_preview", json!({"title": "x"}));
    assert!(missing.contains("markdown"), "{missing}");
    let big = folio.refused("show_preview", json!({"title": "x", "markdown": "a".repeat(1_000_001)}));
    assert!(big.contains("too large"), "{big}");
    folio.refused("show_preview", json!({"title": "x", "markdown": "   "}));
    folio.refused("show_preview", json!({"title": 5, "markdown": "x"}));
    assert!(waiting(&folio).is_empty());
}

#[test]
fn show_preview_refuses_a_sixth_waiting_preview() {
    let mut folio = Folio::started();
    for n in 0..5 {
        folio.ok("show_preview", json!({"title": format!("p{n}"), "markdown": "x"}));
    }
    let refused = folio.refused("show_preview", json!({"title": "p6", "markdown": "x"}));
    assert!(refused.contains("too many previews"), "{refused}");
}
