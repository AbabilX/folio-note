use folio_agent_protocol::{folio_tool_name, folio_write_tool, is_auto_safe_folio_call};
use serde_json::json;

#[test]
fn every_naming_style_finds_the_folio_tool() {
    assert_eq!(folio_tool_name("mcp__folio__read_page"), Some("read_page"));
    assert_eq!(folio_tool_name("mcp_folio_search"), Some("search"));
    assert_eq!(folio_tool_name("edit_page"), Some("edit_page"));
    assert_eq!(folio_write_tool("edit_page (folio MCP Server)"), Some("edit_page"));
    assert_eq!(folio_write_tool("folio/create_page"), Some("create_page"));
    assert_eq!(folio_write_tool("mcp__folio__batch"), Some("batch"));
    assert_eq!(folio_write_tool("mcp__folio__delete_lines"), Some("delete_lines"));
    assert_eq!(folio_tool_name("mcp__folio__page_outline"), Some("page_outline"));
}

#[test]
fn other_tools_are_not_folio_tools() {
    assert_eq!(folio_tool_name("ToolSearch"), None);
    assert_eq!(folio_tool_name("run_shell_command"), None);
    assert_eq!(folio_write_tool("mcp__notion__create_page"), None);
    assert_eq!(folio_write_tool("mcp__folio__read_page"), None);
    assert_eq!(folio_write_tool("folio: recreate_pages"), None);
}

#[test]
fn note_writes_and_deletes_are_auto_safe_but_attach_file_is_not() {
    assert!(is_auto_safe_folio_call(Some("create_page"), None));
    assert!(is_auto_safe_folio_call(Some("create_folder"), None));
    assert!(is_auto_safe_folio_call(Some("rename_node"), None));
    assert!(is_auto_safe_folio_call(Some("move_node"), None));
    assert!(is_auto_safe_folio_call(Some("duplicate_node"), None));
    assert!(is_auto_safe_folio_call(Some("restore_node"), None));
    assert!(is_auto_safe_folio_call(Some("trash_node"), None));
    assert!(!is_auto_safe_folio_call(Some("attach_file"), None));
    assert!(!is_auto_safe_folio_call(None, None));

    let safe_batch = json!({ "calls": [{ "tool": "create_folder" }, { "tool": "move_node" }] });
    let risky_batch = json!({ "calls": [{ "tool": "rename_node" }, { "tool": "attach_file" }] });
    assert!(is_auto_safe_folio_call(Some("batch"), Some(&safe_batch)));
    assert!(!is_auto_safe_folio_call(Some("batch"), Some(&risky_batch)));
    assert!(!is_auto_safe_folio_call(Some("batch"), None));
}

#[test]
fn the_old_cairn_server_name_still_finds_the_tool() {
    assert_eq!(folio_tool_name("mcp__cairn__read_page"), Some("read_page"));
    assert_eq!(folio_write_tool("cairn/create_page"), Some("create_page"));
    assert_eq!(folio_write_tool("edit_page (cairn MCP Server)"), Some("edit_page"));
}

#[test]
fn a_server_that_only_contains_the_word_is_not_folio() {
    assert_eq!(folio_tool_name("mcp__portfolio__edit_page"), None);
    assert_eq!(folio_write_tool("portfolio/create_page"), None);
    assert_eq!(folio_write_tool("mcp__cairns__edit_page"), None);
}

#[test]
fn page_property_tools_are_known() {
    assert_eq!(folio_tool_name("mcp__folio__list_tags"), Some("list_tags"));
    assert_eq!(folio_tool_name("folio/find_pages"), Some("find_pages"));
    assert_eq!(folio_write_tool("mcp__folio__set_properties"), Some("set_properties"));
    assert_eq!(folio_write_tool("mcp__folio__find_pages"), None);
    assert!(is_auto_safe_folio_call(Some("set_properties"), None));
    let calls = json!({ "calls": [{ "tool": "set_properties" }, { "tool": "find_pages" }] });
    assert!(is_auto_safe_folio_call(Some("batch"), Some(&calls)));
}

#[test]
fn a_name_that_holds_a_read_and_a_write_counts_as_the_write() {
    assert_eq!(folio_tool_name("MCP Tool read_page folio trash_node"), Some("trash_node"));
    assert_eq!(folio_tool_name("folio search"), Some("search"));
}

#[test]
fn database_tools_are_known_and_deleting_a_field_always_asks() {
    assert_eq!(folio_tool_name("folio/read_database"), Some("read_database"));
    assert_eq!(folio_write_tool("mcp__folio__read_database"), None);
    for tool in ["create_database", "add_database_row", "set_row_values", "add_database_field", "update_database_field", "add_database_view"] {
        assert_eq!(folio_write_tool(&format!("mcp__folio__{tool}")), Some(tool));
        assert!(is_auto_safe_folio_call(Some(tool), None), "{tool}");
    }
    assert!(!is_auto_safe_folio_call(Some("delete_database_field"), None));
    let calls = json!({ "calls": [{ "tool": "add_database_row" }, { "tool": "delete_database_field" }] });
    assert!(!is_auto_safe_folio_call(Some("batch"), Some(&calls)));
}
