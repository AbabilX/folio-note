mod common;

use common::{Folio, first_number};
use serde_json::{Value, json};

fn page(folio: &mut Folio, markdown: &str) -> i64 {
    let space = folio.home_space();
    first_number(&folio.ok("create_page", json!({"space_id": space, "title": "P", "markdown": markdown})))
}

fn read(folio: &mut Folio, id: i64) -> String {
    folio.ok("read_page", json!({"page_id": id}))
}

#[test]
fn different_body_texts_are_refused_before_anything_is_saved() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let database = first_number(&folio.ok("create_database", json!({"space_id": space, "title": "D"})));
    let before = folio.ok("list_tree", json!({"space_id": space}));
    for (tool, mut arguments) in [("create_page", json!({"space_id": space})), ("add_database_row", json!({"database_id": database}))] {
        arguments["title"] = json!("T");
        arguments["content"] = json!("এক");
        arguments["body"] = json!("দুই");
        let said = folio.refused(tool, arguments.clone());
        assert!(said.contains("\"content\" and \"body\"") && said.contains("Nothing was saved") && said.contains("as \"markdown\""), "{said}");
        arguments["body"] = Value::Null;
        arguments["markdown"] = json!("real");
        let said = folio.refused(tool, arguments);
        assert!(said.contains("\"content\" and \"markdown\""), "{said}");
    }
    assert_eq!(folio.ok("list_tree", json!({"space_id": space})), before);
}

#[test]
fn a_change_with_two_body_texts_leaves_the_page_alone() {
    let mut folio = Folio::started();
    let id = page(&mut folio, "start");
    let said = folio.refused("edit_lines", json!({"page_id": id, "start_line": 1, "new_markdown": "", "content": "x"}));
    assert!(said.contains("as \"new_markdown\""), "{said}");
    assert!(read(&mut folio, id).contains("start"));
}

#[test]
fn equal_body_texts_are_used_once_without_a_note() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    for arguments in [json!({"content": "same", "body": "same"}), json!({"markdown": "same", "text": "same"}), json!({"markdown": "same", "content": ""})] {
        let mut sent = arguments.clone();
        sent["space_id"] = json!(space);
        sent["title"] = json!("E");
        let said = folio.ok("create_page", sent);
        let empty_extra = arguments["content"] == "";
        assert_eq!(said.contains("does not know"), empty_extra, "{said}");
        assert!(read(&mut folio, first_number(&said)).contains("same"));
    }
}

#[test]
fn a_real_text_argument_is_not_treated_as_body() {
    let mut folio = Folio::started();
    let id = page(&mut folio, "| a |\n| - |\n| b |");
    folio.ok("edit_table_cell", json!({"page_id": id, "table_index": 1, "row": 2, "column": 1, "text": "cell", "content": "other"}));
    assert!(read(&mut folio, id).contains("cell"));
}

#[test]
fn id_means_node_id_where_a_tool_takes_a_page_or_a_node() {
    let mut folio = Folio::started();
    let id = page(&mut folio, "- [ ] one");
    folio.ok("set_task", json!({"id": id, "line": 1, "checked": true}));
    folio.ok("edit_page", json!({"file_id": id, "find": "one", "replace": "two"}));
    folio.ok("edit_lines", json!({"id": id, "start_line": 1, "new_markdown": "three"}));
    folio.ok("insert_lines", json!({"id": id, "after_line": 1, "markdown": "four"}));
    folio.ok("delete_lines", json!({"file_id": id, "start_line": 1}));
    assert!(read(&mut folio, id).contains("four"));
    let said = folio.ok("edit_page", json!({"page_id": id, "id": 999, "find": "four", "replace": "five"}));
    assert!(said.contains("does not know \"id\""), "{said}");
    let said = folio.refused("edit_page", json!({"id": id, "file_id": id, "find": "five", "replace": "six"}));
    assert!(said.contains("edit_page takes:"), "{said}");
}

#[test]
fn read_attachment_never_guesses_what_an_id_means() {
    let mut folio = Folio::started();
    let id = page(&mut folio, "x");
    for name in ["id", "file_id"] {
        let mut arguments = json!({});
        arguments[name] = json!(id);
        let said = folio.refused("read_attachment", arguments);
        assert!(said.contains("read_attachment takes:") && said.contains("attachment_id"), "{said}");
    }
}
