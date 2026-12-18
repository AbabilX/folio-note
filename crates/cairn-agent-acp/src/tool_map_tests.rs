use super::*;
use serde_json::json;

fn merged(call: &Value) -> ToolCard {
    let mut card = ToolCard { id: "c".into(), ..ToolCard::default() };
    merge(&mut card, call);
    card
}

#[test]
fn unwraps_agy_call_mcp_tool_server_name_and_arguments() {
    let call = json!({
        "toolCallId": "call_1",
        "title": "MCP Tool create_page",
        "kind": "execute",
        "status": "pending",
        "rawInput": {
            "ServerName": "cairn",
            "ToolName": "create_page",
            "Arguments": { "space_id": 1, "title": "Plan" }
        }
    });
    let card = merged(&call);
    assert_eq!(card.cairn_tool.as_deref(), Some("create_page"));
    assert_eq!(card.kind, "edit");
    assert_eq!(card.input, Some(json!({ "space_id": 1, "title": "Plan" })));
}

#[test]
fn agy_json_encoded_call_becomes_the_cairn_card_with_its_arguments() {
    let call = json!({
        "toolCallId": "call_2",
        "title": "MCP Tool create_page",
        "kind": "execute",
        "status": "completed",
        "rawInput": {
            "ServerName": "\"cairn\"",
            "ToolName": "\"create_page\"",
            "Arguments": "{\"markdown\":\"# Python\\n- [ ] basics\",\"space_id\":1,\"title\":\"Python Basics\"}"
        }
    });
    let card = merged(&call);
    assert_eq!(card.cairn_tool.as_deref(), Some("create_page"));
    assert_eq!(card.input.as_ref().unwrap()["title"], "Python Basics");
    assert_eq!(card.input.as_ref().unwrap()["markdown"], "# Python\n- [ ] basics");
}

#[test]
fn reading_a_tool_schema_shows_a_lookup_without_paths() {
    let call = json!({
        "toolCallId": "call_3",
        "title": "File ../../../../../../.gemini/antigravity-cli/mcp/cairn/create_page.json",
        "kind": "read",
        "status": "completed",
        "locations": [{ "path": "/Users/sam/.gemini/antigravity-cli/mcp/cairn/create_page.json" }],
        "rawInput": { "Path": "\"/Users/sam/.gemini/antigravity-cli/mcp/cairn/create_page.json\"" }
    });
    let card = merged(&call);
    assert_eq!(card.title, "Looked up Folio Note tool · create_page");
    assert_eq!((card.kind.as_str(), card.cairn_tool.as_ref(), card.input.as_ref()), ("read", None, None));
}

#[test]
fn other_server_lookups_name_the_server() {
    let call = json!({ "toolCallId": "x", "title": "File ../.gemini/antigravity-cli/mcp/github/list_issues.json", "kind": "read" });
    assert_eq!(merged(&call).title, "Looked up github tool · list_issues");
}

#[test]
fn cairn_tool_titles_in_any_spelling_map_to_the_cairn_tool() {
    for title in ["mcp__cairn__read_page", "cairn/read_page", "cairn.read_page", "read_page (cairn MCP Server)"] {
        let card = merged(&json!({ "toolCallId": "x", "title": title, "kind": "other" }));
        assert_eq!(card.cairn_tool.as_deref(), Some("read_page"), "{title}");
        assert_eq!(card.kind, "read");
    }
}

#[test]
fn normalizes_read_delete_and_move_kinds_for_cairn_tools() {
    for (tool, expected_kind) in [("list_spaces", "read"), ("trash_node", "delete"), ("move_node", "move")] {
        let call = json!({
            "toolCallId": "c",
            "title": format!("MCP Tool {tool}"),
            "kind": "execute",
            "rawInput": { "ServerName": "cairn", "ToolName": tool, "Arguments": {} }
        });
        assert_eq!(merged(&call).kind, expected_kind);
    }
}

#[test]
fn home_paths_in_titles_and_inputs_are_shortened() {
    let Some(home) = home_dir() else { return };
    let call = json!({
        "toolCallId": "x",
        "title": format!("Read {home}/Documents/a.md"),
        "kind": "read",
        "rawInput": { "Path": format!("{home}/Documents/a.md") }
    });
    let card = merged(&call);
    assert_eq!(card.title, "Read ~/Documents/a.md");
    assert_eq!(card.input, Some(json!({ "Path": "~/Documents/a.md" })));
}
