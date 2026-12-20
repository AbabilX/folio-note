mod common;

use common::{Folio, first_number};
use serde_json::json;

fn template(folio: &mut Folio, title: &str, markdown: &str) -> i64 {
    let space = folio.home_space();
    let id = first_number(&folio.ok("create_page", json!({"space_id": space, "title": title, "markdown": markdown})));
    folio.store().set_template(id, true).unwrap();
    id
}

#[test]
fn list_templates_is_empty_until_the_user_marks_one() {
    let mut folio = Folio::started();
    let empty = folio.ok("list_templates", json!({}));
    assert!(empty.contains("No templates"), "{empty}");
    let id = template(&mut folio, "Brief", "# {{title}}");
    let listed = folio.ok("list_templates", json!({}));
    assert!(listed.contains(&format!("[page {id}] Brief")), "{listed}");
}

#[test]
fn create_from_template_fills_the_placeholders() {
    let mut folio = Folio::started();
    let id = template(&mut folio, "Meeting", "# {{title}}\n\nOn {{date}} at {{time}}");
    let space = folio.home_space();
    let said = folio.ok(
        "create_from_template",
        json!({"template_id": id, "space_id": space, "title": "Standup", "date": "2026-12-20", "time": "09:30"}),
    );
    assert!(said.contains("Standup"), "{said}");
    let created = first_number(said.split("page ").nth(1).unwrap());
    let text = folio.ok("read_page", json!({"page_id": created}));
    assert!(text.contains("# Standup") && text.contains("On 2026-12-20 at 09:30"), "{text}");
    let untouched = folio.ok("read_page", json!({"page_id": id}));
    assert!(untouched.contains("{{date}}"), "{untouched}");
}

#[test]
fn create_from_template_defaults_to_the_templates_space_and_todays_date() {
    let mut folio = Folio::started();
    let id = template(&mut folio, "Log", "Day: {{date}}");
    let said = folio.ok("create_from_template", json!({"template_id": id}));
    let created = first_number(said.split("page ").nth(1).unwrap());
    let text = folio.ok("read_page", json!({"page_id": created}));
    assert!(!text.contains("{{date}}") && text.contains("Day: 20"), "{text}");
}

#[test]
fn create_from_template_refuses_plain_pages_and_bad_input() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let plain = first_number(&folio.ok("create_page", json!({"space_id": space, "title": "Plain", "markdown": "x"})));
    let refused = folio.refused("create_from_template", json!({"template_id": plain}));
    assert!(refused.contains("not a template"), "{refused}");
    let id = template(&mut folio, "T", "x");
    folio.refused("create_from_template", json!({"template_id": id, "date": "2026-02-30"}));
    folio.refused("create_from_template", json!({"template_id": id, "time": "25:00"}));
    folio.refused("create_from_template", json!({"template_id": id, "parent_id": 9999}));
    folio.refused("create_from_template", json!({}));
}

#[test]
fn create_from_template_is_recorded_for_undo() {
    let mut folio = Folio::started();
    let id = template(&mut folio, "T", "x");
    let said = folio.ok("create_from_template", json!({"template_id": id}));
    let created = first_number(said.split("page ").nth(1).unwrap());
    let changes = folio.store().list_agent_changes(created).unwrap();
    assert_eq!(changes[0].tool, "create_from_template");
}

#[test]
fn open_daily_note_creates_then_reopens_the_same_page() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let first = folio.ok("open_daily_note", json!({"space_id": space, "date": "2026-12-20"}));
    assert!(first.contains("Created") && first.contains("2026-12-20") && first.contains("Journal"), "{first}");
    let id = first_number(first.split("page ").nth(1).unwrap());
    let again = folio.ok("open_daily_note", json!({"space_id": space, "date": "2026-12-20"}));
    assert!(again.contains("Opened") && again.contains(&format!("page {id} ")), "{again}");
    let tree = folio.ok("list_tree", json!({"space_id": space}));
    assert!(tree.contains("[folder") && tree.contains("Journal") && tree.contains("2026-12-20"), "{tree}");
}

#[test]
fn open_daily_note_uses_the_daily_template_and_checks_its_input() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    template(&mut folio, "Daily", "## {{title}}\n\n- [ ] plan the day");
    let said = folio.ok("open_daily_note", json!({"space_id": space, "date": "2026-12-21"}));
    let id = first_number(said.split("page ").nth(1).unwrap());
    let text = folio.ok("read_page", json!({"page_id": id}));
    assert!(text.contains("## 2026-12-21") && text.contains("plan the day"), "{text}");
    folio.refused("open_daily_note", json!({"space_id": space, "date": "tomorrow"}));
    folio.refused("open_daily_note", json!({"space_id": 9999}));
    folio.refused("open_daily_note", json!({}));
}

#[test]
fn open_daily_note_without_a_date_uses_todays_utc_date() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let said = folio.ok("open_daily_note", json!({"space_id": space}));
    assert!(said.contains("UTC"), "{said}");
    let (today, _) = folio_store::utc_date_time(folio_store::now_millis());
    assert!(said.contains(&today), "{said}");
}
