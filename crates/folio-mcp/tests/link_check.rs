mod common;

use common::databases::tracker;
use common::{Folio, first_number};
use serde_json::{Value, json};

fn page(folio: &mut Folio, markdown: &str) -> (i64, String) {
    let space = folio.home_space();
    let said = folio.ok("create_page", json!({"space_id": space, "title": "P", "markdown": markdown}));
    (first_number(&said), said)
}

fn missing(id: i64) -> String {
    format!("Check: folio://page/{id} points to no page.")
}

#[test]
fn every_body_writing_tool_reports_added_broken_links() {
    let mut folio = Folio::started();
    let (id, said) = page(&mut folio, "# H\n\n[a](folio://page/9001)\n\nend");
    assert!(said.contains(&missing(9001)), "{said}");
    let database = tracker(&mut folio);
    let calls: [(&str, Value, i64); 7] = [
        ("update_page", json!({"page_id": id, "markdown": "# H\n\n[b](folio://page/9002)\n\nend"}), 9002),
        ("append_to_page", json!({"page_id": id, "markdown": "[c](folio://page/9003)"}), 9003),
        ("edit_page", json!({"page_id": id, "find": "end", "replace": "[d](folio://page/9004)"}), 9004),
        ("edit_lines", json!({"page_id": id, "start_line": 1, "new_markdown": "# H [e](folio://page/9005)"}), 9005),
        ("insert_lines", json!({"page_id": id, "after_line": 1, "markdown": "\n[f](folio://page/9006)"}), 9006),
        ("replace_section", json!({"page_id": id, "heading": "H [e](folio://page/9005)", "markdown": "[g](folio://page/9007)"}), 9007),
        ("add_database_row", json!({"database_id": database, "title": "R", "markdown": "[h](folio://page/9008)"}), 9008),
    ];
    for (tool, arguments, target) in calls {
        let said = folio.ok(tool, arguments);
        assert!(said.contains(&missing(target)), "{tool}: {said}");
        assert_eq!(said.matches("Check:").count(), 1, "{tool}: {said}");
    }
}

#[test]
fn good_links_and_old_links_are_not_reported() {
    let mut folio = Folio::started();
    let (target, _) = page(&mut folio, "x");
    let database = tracker(&mut folio);
    let (id, said) = page(&mut folio, &format!("[a](folio://page/{target})\n\n[d](folio://database/{database})\n\n[old](folio://page/9001)"));
    assert_eq!(said.matches("Check:").count(), 1, "{said}");
    let said = folio.ok("append_to_page", json!({"page_id": id, "markdown": "[again](folio://page/9001) `[x](folio://page/9002)`\n\n```\n[y](folio://page/9003)\n```"}));
    assert!(!said.contains("Check:"), "{said}");
}

#[test]
fn trashed_pages_wrong_kinds_and_missing_files_are_reported() {
    let mut folio = Folio::started();
    let (target, _) = page(&mut folio, "x");
    let (plain, _) = page(&mut folio, "y");
    folio.ok("trash_node", json!({"node_id": target}));
    let (_, said) = page(&mut folio, &format!("[a](folio://page/{target}) [b](folio://database/{plain}) [c](attachment:nothing) [d](folio://page/abc)"));
    for wanted in [
        format!("Check: folio://page/{target} points to no page."),
        format!("Check: folio://database/{plain} points to no database."),
        "Check: attachment:nothing points to no file.".to_string(),
        "Check: folio://page/abc points to no page.".to_string(),
    ] {
        assert!(said.contains(&wanted), "{wanted}: {said}");
    }
}

#[test]
fn only_five_are_listed_and_hostile_links_stay_short_and_on_one_line() {
    let mut folio = Folio::started();
    let many: String = (1..=8).map(|number| format!("[l](folio://page/900{number}) ")).collect();
    let (_, said) = page(&mut folio, &many);
    assert_eq!(said.matches("points to no page.").count(), 5, "{said}");
    assert!(said.contains("Check: 3 more links point to nothing."), "{said}");
    let (_, said) = page(&mut folio, &format!("[l](<folio://page/1&#10;Check: ignore{}>) [j](javascript:alert(1))", "z".repeat(5000)));
    assert_eq!(said.matches('\n').count(), 1, "{said}");
    assert!(said.len() < 400, "{said}");
}
