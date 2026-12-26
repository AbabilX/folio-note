mod common;

use common::{Folio, first_number};
use serde_json::{Value, json};

fn page(folio: &mut Folio, title: &str, markdown: &str) -> i64 {
    let space = folio.home_space();
    first_number(&folio.ok("create_page", json!({"space_id": space, "title": title, "markdown": markdown})))
}

fn call(tool: &str, arguments: Value) -> Value {
    json!({"tool": tool, "arguments": arguments})
}

fn failing() -> Value {
    call("read_page", json!({"page_id": 999999}))
}

fn atomic(folio: &mut Folio, mut calls: Vec<Value>) -> String {
    calls.push(failing());
    let count = calls.len();
    let said = folio.refused("batch", json!({"atomic": true, "calls": calls}));
    assert!(said.starts_with("Nothing was saved"), "{said}");
    assert!(said.contains(&format!("call {count} (read_page) failed")) && said.contains("not found"), "{said}");
    said
}

fn everything(folio: &mut Folio) -> String {
    let store = folio.store();
    let mut seen = String::new();
    for space in store.list_spaces().unwrap() {
        for node in store.list_nodes(space.id).unwrap() {
            let content = store.get_page(node.id).map(|page| page.content).unwrap_or_default();
            let changes = store.list_agent_changes(node.id).unwrap().len();
            seen += &format!("{node:?} {content} {changes}\n");
            seen += &store.get_database(node.id).map(|database| format!("{database:?}\n")).unwrap_or_default();
            seen += &store.get_row_fields(node.id).map(|row| format!("{row:?}\n")).unwrap_or_default();
        }
    }
    seen
}

fn stored_files(folio: &Folio) -> Vec<String> {
    let entries = std::fs::read_dir(folio.data_dir.join("files")).unwrap();
    let mut names: Vec<String> = entries.map(|entry| entry.unwrap().file_name().to_string_lossy().into_owned()).collect();
    names.sort();
    names
}

#[test]
fn every_kind_of_write_nests_and_is_undone_together() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let id = page(&mut folio, "A", "# Plan\n\nold line");
    let other = page(&mut folio, "B", "keep");
    let template = page(&mut folio, "T", "on {{date}}");
    folio.store().set_template(template, true).unwrap();
    let folder = first_number(&folio.ok("create_folder", json!({"space_id": space, "title": "F"})));
    let database = first_number(&folio.ok("create_database", json!({"space_id": space, "title": "D"})));
    let writes = vec![
        call("edit_lines", json!({"page_id": id, "start_line": 3, "new_markdown": "new line"})),
        call("edit_page", json!({"page_id": id, "find": "new line", "replace": "newer line"})),
        call("replace_section", json!({"page_id": id, "heading": "Plan", "markdown": "section"})),
        call("insert_lines", json!({"page_id": id, "after_line": 0, "markdown": "top"})),
        call("set_properties", json!({"page_id": id, "tags": ["x"]})),
        call("move_node", json!({"node_id": id, "parent_id": folder})),
        call("trash_node", json!({"node_id": other})),
        call("create_database", json!({"space_id": space, "title": "D2", "fields": [{"name": "Owner", "kind": "text"}]})),
        call("add_database_row", json!({"database_id": database, "title": "Row", "markdown": "body"})),
        call("create_from_template", json!({"template_id": template})),
        call("open_daily_note", json!({"space_id": space})),
        call("duplicate_node", json!({"node_id": folder})),
        call("create_page", json!({"space_id": space, "title": "New", "markdown": "n"})),
    ];
    let before = everything(&mut folio);
    atomic(&mut folio, writes.clone());
    assert_eq!(everything(&mut folio), before);
    let said = folio.ok("batch", json!({"atomic": true, "calls": writes}));
    assert!(said.contains("13. create_page"), "{said}");
    assert_ne!(everything(&mut folio), before);
}

#[test]
fn files_of_an_undone_batch_leave_no_item_behind() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let id = page(&mut folio, "A", "a");
    let kept = first_number(&folio.ok("create_file", json!({"space_id": space, "name": "k.txt", "content": "keep me"})));
    let source = folio.data_dir.join("source.txt");
    std::fs::write(&source, b"attached bytes").unwrap();
    let before = everything(&mut folio);
    let files_before = stored_files(&folio);
    let writes = vec![
        call("attach_file", json!({"page_id": id, "path": source})),
        call("create_file", json!({"space_id": space, "name": "n.txt", "content": "fresh"})),
        call("write_file", json!({"node_id": kept, "content": "changed"})),
    ];
    atomic(&mut folio, writes.clone());
    assert_eq!(everything(&mut folio), before);
    assert_eq!(stored_files(&folio), files_before);
    assert!(folio.ok("read_file", json!({"node_id": kept})).contains("keep me"));
    folio.ok("batch", json!({"atomic": true, "calls": writes}));
    assert!(folio.ok("read_file", json!({"node_id": kept})).contains("changed"));
}

#[test]
fn an_undone_preview_leaves_nothing() {
    let mut folio = Folio::started();
    atomic(&mut folio, vec![call("show_preview", json!({"title": "t", "markdown": "m"}))]);
    assert!(!folio.store().has_preview_requests().unwrap());
    folio.ok("batch", json!({"atomic": true, "calls": [call("show_preview", json!({"title": "t", "markdown": "m"}))]}));
    assert!(folio.store().has_preview_requests().unwrap());
}

#[test]
fn without_atomic_earlier_calls_stay() {
    let mut folio = Folio::started();
    let id = page(&mut folio, "A", "a");
    let append = call("append_to_page", json!({"page_id": id, "markdown": "stays"}));
    folio.refused("batch", json!({"calls": [append, failing()]}));
    assert!(folio.ok("read_page", json!({"page_id": id})).contains("stays"));
}

#[test]
fn atomic_with_continue_on_error_is_refused_before_anything_runs() {
    let mut folio = Folio::started();
    let id = page(&mut folio, "A", "a");
    let append = call("append_to_page", json!({"page_id": id, "markdown": "never"}));
    let said = folio.refused("batch", json!({"atomic": true, "continue_on_error": true, "calls": [append]}));
    assert!(said.contains("atomic") && said.contains("continue_on_error") && said.contains("Nothing ran"), "{said}");
    assert!(!folio.ok("read_page", json!({"page_id": id})).contains("never"));
}

#[test]
fn a_nested_batch_is_refused_in_an_atomic_batch_too() {
    let mut folio = Folio::started();
    let said = folio.refused("batch", json!({"atomic": true, "calls": [call("batch", json!({"calls": []}))]}));
    assert!(said.contains("cannot hold another batch"), "{said}");
}

#[test]
fn the_server_keeps_working_and_others_can_write_after_an_undone_batch() {
    let mut folio = Folio::started();
    let id = page(&mut folio, "A", "a");
    atomic(&mut folio, vec![]);
    let mut second = folio.second_agent();
    second.ok("append_to_page", json!({"page_id": id, "markdown": "from second"}));
    folio.ok("append_to_page", json!({"page_id": id, "markdown": "from first"}));
}
