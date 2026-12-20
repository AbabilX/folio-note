mod common;

use common::{Folio, first_number};
use serde_json::json;

fn new_page(folio: &mut Folio, title: &str) -> i64 {
    let space = folio.home_space();
    first_number(&folio.ok("create_page", json!({"space_id": space, "title": title, "markdown": "x"})))
}

#[test]
fn create_and_rename_spaces() {
    let mut folio = Folio::started();
    let made = folio.ok("create_space", json!({"name": "  Study  ", "icon": "📚"}));
    let id = first_number(&made);
    assert!(folio.ok("list_spaces", json!({})).contains("📚 Study"));
    folio.ok("rename_space", json!({"space_id": id, "name": "School"}));
    assert!(folio.ok("list_spaces", json!({})).contains("📚 School"));
    folio.ok("rename_space", json!({"space_id": id, "name": "School", "icon": "🏫"}));
    assert!(folio.ok("list_spaces", json!({})).contains("🏫 School"));
}

#[test]
fn space_inputs_are_checked() {
    let mut folio = Folio::started();
    folio.refused("create_space", json!({"name": "   "}));
    folio.refused("create_space", json!({}));
    folio.refused("create_space", json!({"name": "X", "icon": "hi:Rocket01:blue"}));
    folio.refused("create_space", json!({"name": "X", "icon": "<script>"}));
    folio.refused("rename_space", json!({"space_id": 9999, "name": "X"}));
    folio.refused("rename_space", json!({"space_id": "abc", "name": "X"}));
    assert_eq!(folio.ok("list_spaces", json!({})).lines().count(), 1);
}

#[test]
fn set_icon_takes_emoji_and_gallery_icons_only() {
    let mut folio = Folio::started();
    let page = new_page(&mut folio, "Plan");
    folio.ok("set_icon", json!({"node_id": page, "icon": "🌱"}));
    let space = folio.home_space();
    assert!(folio.ok("list_tree", json!({"space_id": space})).contains("🌱 Plan"));
    folio.ok("set_icon", json!({"node_id": page, "icon": "hi:Rocket01:purple"}));
    assert_eq!(folio.store().get_node(page).unwrap().icon, "hi:Rocket01:purple");
    for bad in ["hi:Nope:blue", "hi:Rocket01:black", "img:0000", "javascript:alert(1)", "[x](y)"] {
        folio.refused("set_icon", json!({"node_id": page, "icon": bad}));
    }
    folio.ok("set_icon", json!({"node_id": page, "icon": ""}));
    assert_eq!(folio.store().get_node(page).unwrap().icon, "");
    folio.refused("set_icon", json!({"node_id": 9999, "icon": "🌱"}));
}

#[test]
fn set_icon_leaves_locked_pages_alone() {
    let mut folio = Folio::started();
    let page = new_page(&mut folio, "Plan");
    folio.store().set_locked(page, true).unwrap();
    let refusal = folio.refused("set_icon", json!({"node_id": page, "icon": "🌱"}));
    assert!(refusal.contains("locked"), "{refusal}");
}

#[test]
fn list_icons_shows_names_and_colors() {
    let mut folio = Folio::started();
    let text = folio.ok("list_icons", json!({}));
    assert!(text.contains("Rocket01") && text.contains("purple") && text.contains("hi:<Name>:<color>"));
}

#[test]
fn pin_and_unpin_follow_essentials_rules() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let page = new_page(&mut folio, "Plan");
    let folder = first_number(&folio.ok("create_folder", json!({"space_id": space, "title": "F"})));
    folio.ok("pin_node", json!({"node_id": page}));
    folio.ok("pin_node", json!({"node_id": page}));
    assert!(folio.ok("list_essentials", json!({})).contains(&format!("[page {page}]")));
    assert!(folio.refused("pin_node", json!({"node_id": folder})).contains("folders"));
    folio.ok("unpin_node", json!({"node_id": page}));
    assert!(folio.ok("list_essentials", json!({})).contains("empty"));
    folio.ok("unpin_node", json!({"node_id": page}));
}

#[test]
fn essentials_stop_at_twelve() {
    let mut folio = Folio::started();
    for number in 0..13 {
        let page = new_page(&mut folio, &format!("P{number}"));
        let (text, failed) = folio.call("pin_node", json!({"node_id": page}));
        assert_eq!(failed, number == 12, "{text}");
    }
}

#[test]
fn lock_page_locks_and_nothing_unlocks_it() {
    let mut folio = Folio::started();
    let page = new_page(&mut folio, "Plan");
    folio.ok("lock_page", json!({"node_id": page}));
    assert!(folio.store().get_node(page).unwrap().locked);
    assert!(folio.ok("lock_page", json!({"node_id": page})).contains("already"));
    folio.refused("update_page", json!({"page_id": page, "markdown": "y"}));
    for name in ["unlock_page", "set_locked", "lock_page_off"] {
        let reply = folio.request("tools/call", json!({"name": name, "arguments": {"node_id": page}}));
        assert!(reply["error"].is_object(), "{name} exists");
    }
    folio.refused("lock_page", json!({"node_id": 9999}));
}

#[test]
fn new_look_tools_run_in_a_batch() {
    let mut folio = Folio::started();
    let page = new_page(&mut folio, "Plan");
    let text = folio.ok("batch", json!({"calls": [
        {"tool": "set_icon", "arguments": {"node_id": page, "icon": "🌱"}},
        {"tool": "pin_node", "arguments": {"node_id": page}},
        {"tool": "create_space", "arguments": {"name": "Work"}},
    ]}));
    assert!(text.contains("### 3. create_space"), "{text}");
}
