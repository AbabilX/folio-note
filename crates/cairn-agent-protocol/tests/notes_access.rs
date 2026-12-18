use cairn_agent_protocol::{NotesAccess, WRITES_OFF_REASON, cairn_tool_name, cairn_write_tool, is_auto_safe_cairn_call};
use serde_json::json;

#[test]
fn every_naming_style_finds_the_cairn_tool() {
    assert_eq!(cairn_tool_name("mcp__cairn__read_page"), Some("read_page"));
    assert_eq!(cairn_tool_name("mcp_cairn_search"), Some("search"));
    assert_eq!(cairn_tool_name("edit_page"), Some("edit_page"));
    assert_eq!(cairn_write_tool("edit_page (cairn MCP Server)"), Some("edit_page"));
    assert_eq!(cairn_write_tool("cairn/create_page"), Some("create_page"));
    assert_eq!(cairn_write_tool("mcp__cairn__batch"), Some("batch"));
    assert_eq!(cairn_write_tool("mcp__cairn__delete_lines"), Some("delete_lines"));
    assert_eq!(cairn_tool_name("mcp__cairn__page_outline"), Some("page_outline"));
}

#[test]
fn other_tools_are_not_cairn_tools() {
    assert_eq!(cairn_tool_name("ToolSearch"), None);
    assert_eq!(cairn_tool_name("run_shell_command"), None);
    assert_eq!(cairn_write_tool("mcp__notion__create_page"), None);
    assert_eq!(cairn_write_tool("mcp__cairn__read_page"), None);
    assert_eq!(cairn_write_tool("cairn: recreate_pages"), None);
}

#[test]
fn writes_are_denied_only_while_switched_off() {
    let access = NotesAccess::new(false);
    assert_eq!(access.denial(["Edit", "mcp__cairn__update_page"]), Some(WRITES_OFF_REASON));
    assert_eq!(access.denial(["mcp__cairn__read_page"]), None);
    assert_eq!(access.denial(["Bash"]), None);
    let shared = access.clone();
    shared.set_allow_writes(true);
    assert!(access.allows_writes());
    assert_eq!(access.denial(["mcp__cairn__update_page"]), None);
}

#[test]
fn new_file_management_tools_respect_read_only_and_auto_safety() {
    let access = NotesAccess::new(false);
    assert_eq!(access.denial(["mcp__cairn__list_trash"]), None);
    assert_eq!(access.denial(["mcp__cairn__duplicate_node"]), Some(WRITES_OFF_REASON));
    assert_eq!(access.denial(["mcp__cairn__restore_node"]), Some(WRITES_OFF_REASON));

    assert!(is_auto_safe_cairn_call(Some("create_page"), None));
    assert!(is_auto_safe_cairn_call(Some("create_folder"), None));
    assert!(is_auto_safe_cairn_call(Some("rename_node"), None));
    assert!(is_auto_safe_cairn_call(Some("move_node"), None));
    assert!(is_auto_safe_cairn_call(Some("duplicate_node"), None));
    assert!(is_auto_safe_cairn_call(Some("restore_node"), None));
    assert!(!is_auto_safe_cairn_call(Some("trash_node"), None));
    assert!(!is_auto_safe_cairn_call(Some("attach_file"), None));
    assert!(!is_auto_safe_cairn_call(None, None));

    let safe_batch = json!({ "calls": [{ "tool": "create_folder" }, { "tool": "move_node" }] });
    let destructive_batch = json!({ "calls": [{ "tool": "rename_node" }, { "tool": "trash_node" }] });
    assert!(is_auto_safe_cairn_call(Some("batch"), Some(&safe_batch)));
    assert!(!is_auto_safe_cairn_call(Some("batch"), Some(&destructive_batch)));
    assert!(!is_auto_safe_cairn_call(Some("batch"), None));
}
