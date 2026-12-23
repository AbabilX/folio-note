mod common;

use common::{Folio, first_number};
use serde_json::json;

const PAGE: &str = "- [ ] late @2026-12-01\n- [ ] now @2026-12-24\n- [ ] soon @2026-12-31\n- [ ] far @2027-02-01\n- [ ] plain\n- [ ] code `@2026-12-24`\n- [x] finished @2026-12-01";

fn planned() -> (Folio, i64) {
    let mut folio = Folio::started();
    let space = folio.home_space();
    first_number(&folio.ok("create_page", json!({"space_id": space, "title": "Plan", "markdown": PAGE})));
    (folio, space)
}

fn due(folio: &mut Folio, space: i64, due: &str) -> String {
    folio.ok("list_tasks", json!({"space_id": space, "due": due, "today": "2026-12-24"}))
}

fn words(text: &str) -> Vec<&str> {
    text.lines().skip(1).filter_map(|line| line.split("] ").nth(2)?.split_whitespace().next()).collect()
}

#[test]
fn a_task_shows_its_date() {
    let (mut folio, space) = planned();
    let all = folio.ok("list_tasks", json!({"space_id": space}));
    assert!(all.contains("line 1 · date 2026-12-01 · [ ] late @2026-12-01"), "{all}");
    assert!(all.contains("line 5 · [ ] plain"), "{all}");
    assert!(all.contains("line 6 · [ ] code"), "{all}");
}

#[test]
fn due_filters_by_date() {
    let (mut folio, space) = planned();
    assert_eq!(words(&due(&mut folio, space, "overdue")), ["late"]);
    assert_eq!(words(&due(&mut folio, space, "today")), ["now"]);
    assert_eq!(words(&due(&mut folio, space, "week")), ["now", "soon"]);
    assert_eq!(words(&due(&mut folio, space, "none")), ["plain", "code"]);
}

#[test]
fn today_is_utc_when_missing_and_bad_input_is_refused() {
    let (mut folio, space) = planned();
    folio.ok("list_tasks", json!({"space_id": space, "due": "overdue"}));
    folio.refused("list_tasks", json!({"space_id": space, "due": "soon"}));
    folio.refused("list_tasks", json!({"space_id": space, "due": "today", "today": "24-12-2026"}));
    folio.refused("list_tasks", json!({"space_id": space, "due": 1}));
    assert!(due(&mut folio, space, "today").starts_with("1 open tasks"));
}
