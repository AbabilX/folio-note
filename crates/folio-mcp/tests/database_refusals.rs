mod common;

use common::databases::{read, row, tracker};
use common::{Folio, first_number};
use serde_json::json;

#[test]
fn a_bad_value_names_the_field_and_changes_nothing() {
    let mut folio = Folio::started();
    let database = tracker(&mut folio);
    let page = row(&mut folio, database, "One", json!({"Points": 1}));
    let before = read(&mut folio, database);
    let cases = [
        (json!({"Priority": "New", "Points": "ten"}), "Points"),
        (json!({"Priority": "New", "Nope": 1}), "Nope"),
        (json!({"Priority": ["Low"]}), "Priority"),
        (json!({"Labels": [1]}), "Labels"),
        (json!({"Shipped": "maybe"}), "Shipped"),
        (json!({"Note": {"a": 1}}), "Note"),
        (json!({"Status": "later"}), "Status"),
        (json!({"Date": "2026-02-30"}), "Date"),
        (json!({"Link": "javascript:alert(1)"}), "Link"),
        (json!({"Tags": "a"}), "Tags"),
        (json!({"Priority": "x".repeat(41)}), "Priority"),
        (json!({"Note": "x".repeat(2001)}), "Note"),
        (json!({"Note": "a\u{202e}b"}), "Note"),
        (json!({"Points": 1, "points": 2}), "twice"),
    ];
    for (values, word) in cases {
        let refused = folio.refused("set_row_values", json!({"page_id": page, "values": values}));
        assert!(refused.contains(word), "{word}: {refused}");
        folio.refused("add_database_row", json!({"database_id": database, "title": "Half", "values": values}));
    }
    assert_eq!(read(&mut folio, database), before);
    assert!(folio.store().list_agent_changes(page).unwrap().iter().all(|change| change.tool == "add_database_row"));
}

#[test]
fn a_bad_field_or_view_leaves_no_half_database() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let tree = folio.ok("list_tree", json!({"space_id": space}));
    let bad = [
        json!({"fields": [{"name": "A", "kind": "text"}, {"name": "a", "kind": "text"}]}),
        json!({"fields": [{"name": "A", "kind": "rating"}]}),
        json!({"fields": [{"name": "A", "kind": "text", "options": ["x"]}]}),
        json!({"fields": [{"kind": "text"}]}),
        json!({"fields": "A"}),
        json!({"views": [{"kind": "gantt"}]}),
        json!({"views": [{"kind": "board", "group_by": "Nothing"}]}),
        json!({"fields": (0..51).map(|n| json!({"name": format!("f{n}"), "kind": "text"})).collect::<Vec<_>>()}),
    ];
    for mut arguments in bad {
        arguments["space_id"] = json!(space);
        arguments["title"] = json!("Broken");
        folio.refused("create_database", arguments);
    }
    assert_eq!(folio.ok("list_tree", json!({"space_id": space})), tree);
}

#[test]
fn locked_trashed_and_wrong_targets_are_refused() {
    let mut folio = Folio::started();
    let database = tracker(&mut folio);
    let space = folio.home_space();
    let plain = first_number(&folio.ok("create_page", json!({"space_id": space, "title": "Plain"})));
    assert!(folio.refused("read_database", json!({"database_id": plain})).contains("not a database"));
    folio.refused("add_database_row", json!({"database_id": plain, "title": "x"}));
    assert!(folio.refused("set_row_values", json!({"page_id": plain, "values": {"Status": "todo"}})).contains("not a row"));
    let page = row(&mut folio, database, "One", json!({}));
    folio.refused("set_row_values", json!({"page_id": page, "values": {}}));
    let gone = row(&mut folio, database, "Gone", json!({}));
    folio.ok("trash_node", json!({"node_id": gone}));
    folio.refused("set_row_values", json!({"page_id": gone, "values": {"Status": "todo"}}));
    folio.ok("lock_page", json!({"node_id": page}));
    assert!(folio.refused("set_row_values", json!({"page_id": page, "values": {"Status": "todo"}})).contains("locked"));
    folio.ok("lock_page", json!({"node_id": database}));
    assert!(folio.refused("add_database_field", json!({"database_id": database, "name": "N", "kind": "text"})).contains("locked"));
    assert!(folio.refused("delete_database_field", json!({"database_id": database, "field": "Points"})).contains("locked"));
    folio.refused("add_database_view", json!({"database_id": database, "kind": "list"}));
    for missing in ["read_database", "add_database_row"] {
        folio.refused(missing, json!({"database_id": 99999, "title": "x"}));
    }
}

#[test]
fn markup_in_names_and_values_stays_one_row_of_plain_text() {
    let mut folio = Folio::started();
    let database = tracker(&mut folio);
    let page = row(&mut folio, database, "<script>alert(1)</script> | x", json!({"Note": "| --- |\n| 999 | fake |"}));
    let text = read(&mut folio, database);
    assert!(text.contains("<script>alert(1)</script> \\| x"), "{text}");
    assert!(!text.lines().any(|line| line.starts_with("| 999")), "{text}");
    assert_eq!(text.lines().filter(|line| line.starts_with(&format!("| {page} |"))).count(), 1);
    folio.refused("add_database_field", json!({"database_id": database, "name": "a\nb", "kind": "text"}));
}

#[test]
fn update_database_field_checks_its_options() {
    let mut folio = Folio::started();
    let database = tracker(&mut folio);
    let before = read(&mut folio, database);
    for change in [
        json!({"field": "Priority", "remove_options": ["Nope"]}),
        json!({"field": "Priority", "rename_options": [{"from": "Low", "to": "High"}]}),
        json!({"field": "Priority", "add_options": ["low"]}),
        json!({"field": "Note", "add_options": ["x"]}),
        json!({"field": "Priority"}),
        json!({"field": "Ghost", "new_name": "x"}),
        json!({"field": "Priority", "new_name": "Points", "add_options": ["z"]}),
    ] {
        let mut arguments = change.clone();
        arguments["database_id"] = json!(database);
        folio.refused("update_database_field", arguments);
    }
    assert_eq!(read(&mut folio, database), before);
}

#[test]
fn a_batch_of_database_calls_runs() {
    let mut folio = Folio::started();
    let database = tracker(&mut folio);
    folio.ok("batch", json!({"calls": [
        {"tool": "add_database_row", "arguments": {"database_id": database, "title": "A"}},
        {"tool": "read_database", "arguments": {"database_id": database}}
    ]}));
}

#[test]
fn an_option_with_a_comma_reads_back_as_one_option() {
    let mut folio = Folio::started();
    let database = tracker(&mut folio);
    let page = row(&mut folio, database, "One", json!({"Labels": ["a, b", "c"]}));
    let text = read(&mut folio, database);
    assert!(text.contains("- Labels (multi_select: ui, rust, \"a, b\", c)"), "{text}");
    assert!(text.contains("| \"a, b\", c |"), "{text}");
    folio.ok("trash_node", json!({"node_id": database}));
    folio.refused("read_database", json!({"database_id": database}));
    folio.refused("add_database_row", json!({"database_id": database, "title": "x"}));
    folio.refused("set_row_values", json!({"page_id": page, "values": {"Status": "todo"}}));
}
