use super::*;
use serde_json::json;

fn schema_read() -> Value {
    json!({
        "sessionUpdate": "tool_call",
        "toolCallId": "call_9",
        "title": "File ../../../../../../.gemini/antigravity-cli/mcp/folio/create_page.json",
        "kind": "read",
        "status": "in_progress",
        "locations": [{ "path": "/Users/sam/.gemini/antigravity-cli/mcp/folio/create_page.json" }],
        "rawInput": { "Path": "\"/Users/sam/.gemini/antigravity-cli/mcp/folio/create_page.json\"" }
    })
}

#[test]
fn json_encoded_agy_fields_are_decoded() {
    let call = json!({
        "rawInput": { "ServerName": "\"folio\"", "ToolName": "\"create_page\"", "Arguments": "{\"space_id\":1,\"title\":\"Python Basics\"}" }
    });
    let mcp = mcp_call(&call).unwrap();
    assert_eq!((mcp.server.as_str(), mcp.tool.as_str()), ("folio", "create_page"));
    assert_eq!(mcp.args, Some(json!({ "space_id": 1, "title": "Python Basics" })));
}

#[test]
fn plain_strings_stay_as_they_are() {
    assert_eq!(decoded(&json!("[link](x)")), json!("[link](x)"));
    assert_eq!(decoded(&json!("42")), json!("42"));
    assert_eq!(decoded(&json!("\"quoted\"")), json!("quoted"));
}

#[test]
fn reading_an_antigravity_tool_schema_is_a_lookup_not_a_call() {
    let call = schema_read();
    assert_eq!(schema_lookup(&call), Some(ToolLookup { server: "folio".into(), tool: "create_page".into() }));
    assert!(names_of(&call).is_empty(), "a schema read must never count as a Folio Note write");
    assert!(is_safe_folio_lookup(&call));
}

#[test]
fn lookup_found_from_the_title_alone() {
    let call = json!({ "title": "File ../../.gemini/antigravity-cli/mcp/github/list_issues.json" });
    assert_eq!(schema_lookup(&call), Some(ToolLookup { server: "github".into(), tool: "list_issues".into() }));
    assert!(!is_safe_folio_lookup(&call), "no absolute path, so never auto-allowed");
}

#[test]
fn crafted_paths_are_not_safe_lookups() {
    let call = json!({
        "title": "File x",
        "locations": [{ "path": "/Users/sam/.gemini/antigravity-cli/mcp/folio/../../../../.ssh/mcp/folio/read_page.json" }]
    });
    assert!(!is_safe_folio_lookup(&call));
    let other = json!({ "title": "File x", "locations": [{ "path": "/tmp/mcp/folio/read_page.json" }] });
    assert!(!is_safe_folio_lookup(&other));
    let unknown = json!({ "title": "File x", "locations": [{ "path": "/Users/sam/.gemini/antigravity-cli/mcp/folio/drop_all.json" }] });
    assert!(!is_safe_folio_lookup(&unknown));
}

#[test]
fn real_mcp_calls_are_not_lookups() {
    let call = json!({ "title": "MCP Tool create_page", "rawInput": { "ServerName": "folio", "ToolName": "create_page", "Arguments": {} } });
    assert_eq!(schema_lookup(&call), None);
    assert!(names_of(&call).contains(&"folio/create_page".to_string()));
}

#[test]
fn old_cairn_schema_lookups_are_still_safe() {
    let call = json!({ "title": "File x", "locations": [{ "path": "/Users/sam/.gemini/antigravity-cli/mcp/cairn/read_page.json" }] });
    assert_eq!(schema_lookup(&call), Some(ToolLookup { server: "cairn".into(), tool: "read_page".into() }));
    assert!(is_safe_folio_lookup(&call));
    let mixed = json!({ "title": "File x", "locations": [{ "path": "/Users/sam/.gemini/antigravity-cli/mcp/folio/read_page.json" }], "rawInput": { "Path": "/Users/sam/.gemini/antigravity-cli/mcp/portfolio/read_page.json" } });
    assert!(!is_safe_folio_lookup(&mixed));
}

#[test]
fn a_title_that_names_a_read_never_hides_the_real_write_call() {
    let call = json!({ "title": "folio read_page", "rawInput": { "ServerName": "folio", "ToolName": "trash_node", "Arguments": {} } });
    assert_eq!(folio_tool_of(&call), Some("trash_node"));
    assert_eq!(folio_tool_of(&json!({ "title": "folio read_page" })), Some("read_page"));
    assert_eq!(folio_tool_of(&json!({ "title": "ls -la" })), None);
}
