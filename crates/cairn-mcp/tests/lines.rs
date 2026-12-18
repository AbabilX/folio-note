mod common;

use common::{Cairn, first_number};
use serde_json::{Value, json};

fn page_with(cairn: &mut Cairn, markdown: &str) -> i64 {
    let space = cairn.home_space();
    first_number(&cairn.ok("create_page", json!({"space_id": space, "title": "Big", "markdown": markdown})))
}

fn revision_of(text: &str) -> String {
    let after = text.split("revision ").nth(1).expect("revision in reply");
    after.chars().take_while(|c| c.is_ascii_alphanumeric()).collect()
}

fn raw_body(cairn: &mut Cairn, page: i64) -> String {
    let text = cairn.ok("read_page", json!({"page_id": page, "numbered": false}));
    text.splitn(3, '\n').nth(2).unwrap_or("").trim_start_matches('\n').to_string()
}

#[test]
fn read_page_numbers_lines_and_reads_ranges() {
    let mut cairn = Cairn::started();
    let page = page_with(&mut cairn, "# One\n\nTwo\n\nThree");
    let text = cairn.ok("read_page", json!({"page_id": page}));
    assert!(text.starts_with(&format!("# Big\npage {page} · lines 1-5 of 5 · revision ")), "{text}");
    assert!(text.contains("     1\t# One\n     2\t\n     3\tTwo\n"), "{text}");
    let range = cairn.ok("read_page", json!({"page_id": page, "start_line": 3, "end_line": 3}));
    assert!(range.contains("lines 3-3 of 5") && range.ends_with("     3\tTwo\n"), "{range}");
    assert_eq!(revision_of(&text), revision_of(&range));
    assert!(cairn.refused("read_page", json!({"page_id": page, "start_line": 9})).contains("5 lines"));
}

#[test]
fn edit_insert_and_delete_lines() {
    let mut cairn = Cairn::started();
    let page = page_with(&mut cairn, "A\n\nB\n\nC");
    let reply = cairn.ok("edit_lines", json!({"page_id": page, "start_line": 3, "end_line": 3, "new_markdown": "B **bold**"}));
    assert!(reply.contains("     3\tB **bold**") && reply.contains("revision "), "{reply}");
    cairn.ok("insert_lines", json!({"page_id": page, "after_line": 0, "markdown": "# Top\n"}));
    cairn.ok("delete_lines", json!({"page_id": page, "start_line": 7, "end_line": 7}));
    assert_eq!(raw_body(&mut cairn, page), "# Top\n\nA\n\nB **bold**\n");
    let tools: Vec<String> = cairn.store().list_agent_changes(page).unwrap().into_iter().map(|c| c.tool).collect();
    assert_eq!(&tools[..3], &["delete_lines", "insert_lines", "edit_lines"]);
}

#[test]
fn a_stale_revision_is_refused() {
    let mut cairn = Cairn::started();
    let page = page_with(&mut cairn, "A\n\nB");
    let first = revision_of(&cairn.ok("read_page", json!({"page_id": page})));
    cairn.ok("edit_lines", json!({"page_id": page, "start_line": 1, "end_line": 1, "new_markdown": "A2", "if_revision": first}));
    let refusal = cairn.refused("edit_lines", json!({"page_id": page, "start_line": 3, "end_line": 3, "new_markdown": "B2", "if_revision": first}));
    assert!(refusal.contains("changed") && refusal.contains("lines 3-3"), "{refusal}");
    assert_eq!(raw_body(&mut cairn, page), "A2\n\nB\n");
}

#[test]
fn one_line_edit_in_a_big_page_keeps_everything_else() {
    let mut cairn = Cairn::started();
    let block = "## Part\n\nবাংলা **লেখা** and ==mark==.\n\n> 💡 Callout here\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n\n- [ ] task\n- [x] done\n\n```rust\nfn x() {}\n```\n\n";
    let page = page_with(&mut cairn, &block.repeat(40));
    let before = raw_body(&mut cairn, page);
    let lines: Vec<&str> = before.lines().collect();
    let target = 3 + 17 * 20;
    assert_eq!(lines[target - 1], "বাংলা **লেখা** and ==mark==.");
    cairn.ok("edit_lines", json!({"page_id": page, "start_line": target, "end_line": target, "new_markdown": "Changed."}));
    let after = raw_body(&mut cairn, page);
    let mut expected: Vec<&str> = lines.clone();
    expected[target - 1] = "Changed.";
    assert_eq!(after, expected.join("\n") + "\n");
}

#[test]
fn edit_page_supports_lists_all_and_occurrence() {
    let mut cairn = Cairn::started();
    let page = page_with(&mut cairn, "cat one\n\ncat two\n\ncat three");
    cairn.ok("edit_page", json!({"page_id": page, "find": "cat", "replace": "dog", "occurrence": 2}));
    assert_eq!(raw_body(&mut cairn, page), "cat one\n\ndog two\n\ncat three\n");
    cairn.ok("edit_page", json!({"page_id": page, "find": "cat", "replace": "cow", "replace_all": true}));
    assert_eq!(raw_body(&mut cairn, page), "cow one\n\ndog two\n\ncow three\n");
    let edits = json!([{"find": "one", "replace": "1"}, {"find": "missing", "replace": "x"}]);
    assert!(cairn.refused("edit_page", json!({"page_id": page, "edits": edits})).contains("missing"));
    assert_eq!(raw_body(&mut cairn, page), "cow one\n\ndog two\n\ncow three\n");
    let edits = json!([{"find": "one", "replace": "1"}, {"find": "two", "replace": "2"}]);
    cairn.ok("edit_page", json!({"page_id": page, "edits": edits}));
    assert_eq!(raw_body(&mut cairn, page), "cow 1\n\ndog 2\n\ncow three\n");
}

#[test]
fn outline_and_replace_section() {
    let mut cairn = Cairn::started();
    let page = page_with(&mut cairn, "Intro\n\n# Plan\n\nold\n\n## Detail\n\nd\n\n# Notes\n\nn");
    let outline = cairn.ok("page_outline", json!({"page_id": page}));
    assert!(outline.contains("lines 3-10: # Plan (3 blocks)"), "{outline}");
    assert!(outline.contains("lines 7-10:   ## Detail (1 block)"), "{outline}");
    assert!(outline.contains("lines 1-2: (before the first heading, 1 block)"), "{outline}");
    cairn.ok("replace_section", json!({"page_id": page, "heading": "plan", "markdown": "new body"}));
    assert_eq!(raw_body(&mut cairn, page), "Intro\n\n# Plan\n\nnew body\n\n# Notes\n\nn\n");
    cairn.ok("replace_section", json!({"page_id": page, "heading": "# Notes", "markdown": "last"}));
    assert!(raw_body(&mut cairn, page).ends_with("# Notes\n\nlast\n"));
    assert!(cairn.refused("replace_section", json!({"page_id": page, "heading": "Nope", "markdown": "x"})).contains("Plan"));
}

#[test]
fn set_task_and_table_cell() {
    let mut cairn = Cairn::started();
    let page = page_with(&mut cairn, "- [ ] buy milk\n- [x] call\n\n| Name | n |\n| --- | --- |\n| apple | 3 |");
    cairn.ok("set_task", json!({"page_id": page, "line": 1, "checked": true}));
    cairn.ok("set_task", json!({"page_id": page, "line": 2, "checked": false}));
    assert!(cairn.refused("set_task", json!({"page_id": page, "line": 4, "checked": true})).contains("not a task"));
    cairn.ok("edit_table_cell", json!({"page_id": page, "table_index": 1, "row": 2, "column": 2, "text": "**30**"}));
    assert_eq!(raw_body(&mut cairn, page), "- [x] buy milk\n- [ ] call\n\n| Name | n |\n| --- | --- |\n| apple | **30** |\n");
    assert!(cairn.refused("edit_table_cell", json!({"page_id": page, "table_index": 2, "row": 1, "column": 1, "text": "x"})).contains("1 table"));
}

#[test]
fn new_tools_respect_locks() {
    let mut cairn = Cairn::started();
    let page = page_with(&mut cairn, "- [ ] a");
    cairn.store().set_locked(page, true).unwrap();
    let locked = "This page is locked in Folio Note";
    let calls: Vec<(&str, Value)> = vec![
        ("edit_lines", json!({"page_id": page, "start_line": 1, "end_line": 1, "new_markdown": "x"})),
        ("insert_lines", json!({"page_id": page, "after_line": 0, "markdown": "x"})),
        ("delete_lines", json!({"page_id": page, "start_line": 1, "end_line": 1})),
        ("set_task", json!({"page_id": page, "line": 1, "checked": true})),
        ("trash_node", json!({"node_id": page})),
    ];
    for (tool, arguments) in calls {
        assert!(cairn.refused(tool, arguments).contains(locked), "{tool}");
    }
}
