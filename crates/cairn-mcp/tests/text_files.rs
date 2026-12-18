mod common;

use common::{Cairn, first_number};
use serde_json::json;

fn file_with(cairn: &mut Cairn, name: &str, content: &str) -> i64 {
    let space = cairn.home_space();
    first_number(&cairn.ok("create_file", json!({"space_id": space, "name": name, "content": content})))
}

fn attachment_of(cairn: &Cairn, node: i64) -> String {
    cairn.store().get_node(node).unwrap().attachment_id.unwrap()
}

#[test]
fn create_read_and_edit_a_markdown_file() {
    let mut cairn = Cairn::started();
    let file = file_with(&mut cairn, "notes.md", "one\ntwo\nthree\n");
    let text = cairn.ok("read_file", json!({"node_id": file}));
    assert!(text.starts_with(&format!("# notes.md\nfile {file} · lines 1-3 of 3 · revision ")), "{text}");
    assert!(text.ends_with("     1\tone\n     2\ttwo\n     3\tthree\n"), "{text}");
    let old_attachment = attachment_of(&cairn, file);
    cairn.ok("edit_lines", json!({"node_id": file, "start_line": 2, "end_line": 2, "new_markdown": "TWO"}));
    cairn.ok("insert_lines", json!({"node_id": file, "after_line": 3, "markdown": "four"}));
    cairn.ok("delete_lines", json!({"node_id": file, "start_line": 1, "end_line": 1}));
    cairn.ok("edit_page", json!({"node_id": file, "find": "three", "replace": "3"}));
    let raw = cairn.ok("read_file", json!({"node_id": file, "numbered": false}));
    assert!(raw.ends_with("\n\nTWO\n3\nfour\n"), "{raw}");
    let new_attachment = attachment_of(&cairn, file);
    assert_ne!(old_attachment, new_attachment);
    let old_path = cairn.data_dir.join("files").join(format!("{old_attachment}.md"));
    assert_eq!(std::fs::read_to_string(old_path).unwrap(), "one\ntwo\nthree\n");
    let tools: Vec<String> = cairn.store().list_agent_changes(file).unwrap().into_iter().map(|c| c.tool).collect();
    assert_eq!(tools, vec!["edit_page", "delete_lines", "insert_lines", "edit_lines", "create_file"]);
}

#[test]
fn write_file_replaces_and_checks_revision() {
    let mut cairn = Cairn::started();
    let file = file_with(&mut cairn, "todo.txt", "a\n");
    cairn.ok("write_file", json!({"node_id": file, "content": "b\n"}));
    let refusal = cairn.refused("write_file", json!({"node_id": file, "content": "c\n", "if_revision": "000000000000"}));
    assert!(refusal.contains("changed"), "{refusal}");
    assert!(cairn.ok("read_file", json!({"node_id": file})).ends_with("     1\tb\n"));
}

#[test]
fn only_small_text_files_are_editable() {
    let mut cairn = Cairn::started();
    let space = cairn.home_space();
    assert!(cairn.refused("create_file", json!({"space_id": space, "name": "a.pdf", "content": "x"})).contains(".md"));
    let big = "x".repeat(5 * 1024 * 1024 + 1);
    assert!(cairn.refused("create_file", json!({"space_id": space, "name": "a.md", "content": big})).contains("5 MB"));
    let page = first_number(&cairn.ok("create_page", json!({"space_id": space, "title": "P"})));
    let source = cairn.data_dir.join("pic.png");
    std::fs::write(&source, b"png").unwrap();
    cairn.ok("attach_file", json!({"page_id": page, "path": source}));
    let store = cairn.store();
    let attachment = store.save_attachment(b"\x89PNG", "pic.png", "image/png", &cairn.data_dir.join("files")).unwrap();
    let image = store.create_node(space, None, "file", "pic.png", Some(&attachment.id)).unwrap();
    assert!(cairn.refused("read_file", json!({"node_id": image.id})).contains("text file"));
    assert!(cairn.refused("read_file", json!({"node_id": page})).contains("not a file"));
}

#[test]
fn grep_finds_lines_in_pages_and_files() {
    let mut cairn = Cairn::started();
    let space = cairn.home_space();
    let page = first_number(&cairn.ok("create_page", json!({"space_id": space, "title": "Trip", "markdown": "Pack bags\n\nFly to Sylhet"})));
    let file = file_with(&mut cairn, "list.md", "sylhet tea\nother\n");
    let gone = first_number(&cairn.ok("create_page", json!({"space_id": space, "title": "Old", "markdown": "Sylhet old"})));
    cairn.ok("trash_node", json!({"node_id": gone}));
    let found = cairn.ok("grep", json!({"query": "sylhet"}));
    assert!(found.contains(&format!("{page} · page · Trip · line 3: Fly to Sylhet")), "{found}");
    assert!(found.contains(&format!("{file} · file · list.md · line 1: sylhet tea")), "{found}");
    assert!(found.starts_with("2 matches in 2 items"), "{found}");
    assert!(cairn.ok("grep", json!({"query": "sylhet", "case_sensitive": true})).starts_with("1 match in 1 item"));
    assert!(cairn.ok("grep", json!({"query": "Syl", "whole_word": true})).starts_with("0 matches"));
    assert!(cairn.ok("grep", json!({"query": "^Fly\\b", "regex": true})).starts_with("1 match"));
    assert!(cairn.ok("grep", json!({"query": "a.c"})).starts_with("0 matches"));
    assert!(cairn.refused("grep", json!({"query": "(", "regex": true})).contains("regex"));
}

#[test]
fn trash_node_moves_a_subtree_to_trash() {
    let mut cairn = Cairn::started();
    let space = cairn.home_space();
    let folder = first_number(&cairn.ok("create_folder", json!({"space_id": space, "title": "F"})));
    cairn.ok("create_page", json!({"space_id": space, "parent_id": folder, "title": "Inside"}));
    let reply = cairn.ok("trash_node", json!({"node_id": folder}));
    assert!(reply.contains("Trash") && reply.contains("restore"), "{reply}");
    assert!(cairn.ok("list_tree", json!({"space_id": space})).contains("empty"));
    assert_eq!(cairn.store().list_trash(space).unwrap().len(), 1);
    let locked = first_number(&cairn.ok("create_folder", json!({"space_id": space, "title": "G"})));
    let page = first_number(&cairn.ok("create_page", json!({"space_id": space, "parent_id": locked, "title": "Signed"})));
    cairn.store().set_locked(page, true).unwrap();
    assert!(cairn.refused("trash_node", json!({"node_id": locked})).contains("locked"));
}

#[test]
fn batch_runs_calls_in_order() {
    let mut cairn = Cairn::started();
    let space = cairn.home_space();
    let calls = json!([
        {"tool": "create_page", "arguments": {"space_id": space, "title": "A"}},
        {"tool": "list_tree", "arguments": {"space_id": space}},
        {"tool": "read_page", "arguments": {"page_id": 99999}},
        {"tool": "list_spaces", "arguments": {}}
    ]);
    let stopped = cairn.refused("batch", json!({"calls": calls}));
    assert!(stopped.contains("1. create_page") && stopped.contains("3. read_page (error)") && !stopped.contains("4. list_spaces"), "{stopped}");
    let all = cairn.refused("batch", json!({"calls": calls, "continue_on_error": true}));
    assert!(all.contains("4. list_spaces"), "{all}");
    let nested = json!([{"tool": "batch", "arguments": {"calls": []}}]);
    assert!(cairn.refused("batch", json!({"calls": nested})).contains("batch"));
    let many: Vec<_> = (0..51).map(|_| json!({"tool": "list_spaces", "arguments": {}})).collect();
    assert!(cairn.refused("batch", json!({"calls": many})).contains("50"));
}
