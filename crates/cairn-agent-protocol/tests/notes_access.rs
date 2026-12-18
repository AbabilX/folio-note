use cairn_agent_protocol::{NotesAccess, WRITES_OFF_REASON, cairn_tool_name, cairn_write_tool};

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
