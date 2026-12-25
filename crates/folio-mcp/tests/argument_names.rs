mod common;

use common::{Folio, first_number};
use serde_json::{Map, Value, json};

const BANGLA: &str = "আমার বাজারের তালিকা";

fn page(folio: &mut Folio, markdown: &str) -> i64 {
    let space = folio.home_space();
    first_number(&folio.ok("create_page", json!({"space_id": space, "title": "P", "markdown": markdown})))
}

fn body(folio: &mut Folio, id: i64) -> String {
    folio.ok("read_page", json!({"page_id": id}))
}

#[test]
fn a_page_body_sent_under_another_name_is_not_lost() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    for name in ["content", "body", "text", "new_text", "new_content", "new_markdown"] {
        let mut arguments = json!({"space_id": space, "title": name});
        arguments[name] = json!(BANGLA);
        let said = folio.ok("create_page", arguments);
        assert!(!said.contains("does not know"), "{said}");
        let text = body(&mut folio, first_number(&said));
        assert!(text.contains(BANGLA), "{name}: {text}");
    }
}

#[test]
fn file_and_line_tools_take_their_own_body_name() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let file = first_number(&folio.ok("create_file", json!({"space_id": space, "title": "a.md", "text": BANGLA})));
    assert!(folio.ok("read_file", json!({"file_id": file})).contains(BANGLA));
    let id = page(&mut folio, "one");
    folio.ok("edit_lines", json!({"page_id": id, "start_line": 1, "content": "two"}));
    assert!(body(&mut folio, id).contains("two"));
}

#[test]
fn ids_titles_and_parents_have_other_names() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let folder = first_number(&folio.ok("create_folder", json!({"space_id": space, "name": "F"})));
    let id = first_number(&folio.ok("create_page", json!({"space_id": space, "folder_id": folder, "name": "Inside"})));
    folio.ok("rename_node", json!({"id": id, "new_title": "নতুন নাম"}));
    let tree = folio.ok("list_tree", json!({"space_id": space}));
    assert!(tree.contains("নতুন নাম"), "{tree}");
    assert_eq!(folio.store().get_node(id).unwrap().parent_id, Some(folder));
    let made = folio.ok("create_space", json!({"title": "Work"}));
    assert!(made.contains("Work"), "{made}");
}

#[test]
fn edit_page_takes_old_and_new_text_also_inside_edits() {
    let mut folio = Folio::started();
    let id = page(&mut folio, "alpha beta");
    folio.ok("edit_page", json!({"page_id": id, "old_text": "alpha", "new_text": "gamma"}));
    folio.ok("edit_page", json!({"page_id": id, "edits": [{"old_string": "beta", "new_string": "delta"}]}));
    assert!(body(&mut folio, id).contains("gamma delta"));
}

#[test]
fn a_revision_under_its_short_name_is_still_checked() {
    let mut folio = Folio::started();
    let id = page(&mut folio, "one");
    let refused = folio.refused("update_page", json!({"page_id": id, "markdown": "two", "revision": "stale"}));
    assert!(body(&mut folio, id).contains("one"), "{refused}");
}

#[test]
fn a_name_a_tool_already_uses_is_left_alone() {
    let mut folio = Folio::started();
    let id = page(&mut folio, "| a |\n| - |\n| b |");
    folio.ok("edit_table_cell", json!({"page_id": id, "table_index": 1, "row": 2, "column": 1, "text": "cell"}));
    assert!(body(&mut folio, id).contains("cell"));
}

#[test]
fn two_other_names_or_a_given_real_name_map_nothing() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let said = folio.ok("create_page", json!({"space_id": space, "title": "A", "content": "x", "body": "y"}));
    assert!(said.ends_with("\n\nNote: create_page does not know \"body\", \"content\", so they were ignored. It takes: space_id (required), title (required), markdown, parent_id."), "{said}");
    let said = folio.ok("create_page", json!({"space_id": space, "title": "B", "markdown": "real", "content": "other"}));
    assert!(said.contains("does not know \"content\", so it was ignored"), "{said}");
    assert!(body(&mut folio, first_number(&said)).contains("real"));
}

#[test]
fn a_null_real_name_does_not_hide_the_text() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let said = folio.ok("create_page", json!({"space_id": space, "title": "N", "markdown": null, "content": "kept"}));
    assert!(body(&mut folio, first_number(&said)).contains("kept"));
}

#[test]
fn unknown_names_are_capped_shortened_and_cleaned() {
    let mut folio = Folio::started();
    let mut arguments = Map::new();
    for index in 0..8 {
        arguments.insert(format!("x{index}"), json!(1));
    }
    let said = folio.ok("list_spaces", Value::Object(arguments));
    assert!(said.contains("\"x4\"") && !said.contains("\"x5\"") && said.contains("and 3 more"), "{said}");
    assert!(said.contains("It takes: nothing."), "{said}");
    let said = folio.ok("list_spaces", json!({ "ব".repeat(5000): 1, "a\nb\u{1b}\u{202e}c": 2 }));
    let note = said.lines().last().unwrap();
    assert!(note.starts_with("Note: ") && note.contains(&"ব".repeat(40)) && !note.contains(&"ব".repeat(41)), "{said}");
    assert!(!said.contains('\u{1b}') && !said.contains('\u{202e}') && !said.contains("a\nb"), "{said}");
}

#[test]
fn a_missing_argument_lists_what_the_tool_takes_and_the_spaces() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let refused = folio.refused("create_page", json!({"title": "T"}));
    assert!(refused.contains("space_id is required"), "{refused}");
    assert!(refused.contains("\ncreate_page takes: space_id (required), title (required), markdown, parent_id."), "{refused}");
    let name = folio.store().get_space(space).unwrap().name;
    assert!(refused.contains(&format!("\n{space} {name}")), "{refused}");
    let refused = folio.refused("edit_page", json!({"find": "a", "replace": "b"}));
    assert!(refused.contains("\nedit_page takes: ") && !refused.contains("Spaces:"), "{refused}");
    let other = folio.refused("read_page", json!({"page_id": 9999}));
    assert!(!other.contains("takes:"), "{other}");
}

#[test]
fn arguments_that_are_not_an_object_are_refused_cleanly() {
    let mut folio = Folio::started();
    for arguments in [json!("text"), json!([1, 2]), json!(7), json!(true)] {
        let refused = folio.refused("create_page", arguments);
        assert!(refused.contains("is required"), "{refused}");
    }
}

#[test]
fn batch_items_get_the_same_help() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let said = folio.ok("batch", json!({"calls": [
        {"tool": "create_page", "arguments": {"space_id": space, "title": "B", "content": BANGLA}},
        {"tool": "list_spaces", "arguments": {"extra": 1}}
    ]}));
    assert!(said.contains("does not know \"extra\""), "{said}");
    assert!(folio.ok("grep", json!({"query": BANGLA})).contains(BANGLA));
}

#[test]
fn read_attachment_takes_other_names_and_keeps_the_note_apart() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let file = first_number(&folio.ok("create_file", json!({"space_id": space, "name": "a.txt", "content": "inside"})));
    let reply = folio.request("tools/call", json!({"name": "read_attachment", "arguments": {"node_id": file, "zzz": 1}}));
    let content = reply["result"]["content"].as_array().unwrap();
    assert!(content[0]["text"].as_str().unwrap().contains("inside"));
    assert!(!content[0]["text"].as_str().unwrap().contains("does not know"));
    assert!(content.last().unwrap()["text"].as_str().unwrap().starts_with("Note: read_attachment does not know \"zzz\""));
}

#[test]
fn every_tool_accepts_its_own_names_without_a_note() {
    let mut folio = Folio::started();
    let listed = folio.request("tools/list", json!({}));
    for tool in listed["result"]["tools"].as_array().unwrap() {
        let name = tool["name"].as_str().unwrap();
        let properties = tool["inputSchema"]["properties"].as_object().unwrap();
        let arguments: Map<String, Value> = properties.keys().map(|key| (key.clone(), json!(999999))).collect();
        let (text, _) = folio.call(name, Value::Object(arguments));
        assert!(!text.contains("does not know"), "{name}: {text}");
    }
}
