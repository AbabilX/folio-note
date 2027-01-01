mod common;

use common::Folio;
use serde_json::json;

#[test]
fn initialize_answers_with_the_clients_known_version() {
    let mut folio = Folio::start();
    let reply = folio.request("initialize", json!({"protocolVersion": "2025-03-26", "capabilities": {}}));
    let result = &reply["result"];
    assert_eq!(reply["jsonrpc"], "2.0");
    assert_eq!(result["protocolVersion"], "2025-03-26");
    assert_eq!(result["serverInfo"]["name"], "folio");
    assert_eq!(result["serverInfo"]["title"], "Folio Note");
    assert!(result["serverInfo"]["version"].is_string());
    assert!(result["capabilities"]["tools"].is_object());
    assert!(result["instructions"].as_str().unwrap().contains("read_page"));
}

#[test]
fn initialize_falls_back_to_latest_version() {
    let mut folio = Folio::start();
    let reply = folio.request("initialize", json!({"protocolVersion": "1999-01-01"}));
    assert_eq!(reply["result"]["protocolVersion"], "2025-06-18");
}

#[test]
fn lists_every_tool_with_a_schema() {
    let mut folio = Folio::started();
    let reply = folio.request("tools/list", json!({}));
    let tools = reply["result"]["tools"].as_array().unwrap();
    let mut names: Vec<&str> = tools.iter().map(|t| t["name"].as_str().unwrap()).collect();
    names.sort();
    let expected = [
        "add_database_field", "add_database_row", "add_database_view", "add_table_column", "add_table_row", "append_to_page", "attach_file", "backlinks", "batch", "create_database", "create_file",
        "create_folder", "create_from_template", "create_page", "create_space", "delete_database_field", "delete_lines", "delete_table_column", "delete_table_row",
        "draw_picture", "duplicate_node", "edit_lines", "edit_page", "edit_table_cell", "find_pages", "grep", "insert_lines", "list_essentials",
        "list_icons", "list_spaces", "list_tags", "list_tasks", "list_templates", "list_trash", "list_tree", "lock_page", "make_pdf", "move_node", "open_daily_note", "page_outline",
        "pin_node", "read_attachment", "read_database", "read_file", "read_page", "recent_pages", "rename_node", "rename_space", "replace_section",
        "restore_node", "search", "set_icon", "set_properties", "set_row_values", "set_task", "show_preview", "trash_node", "unpin_node", "update_database_field", "update_page", "write_file",
    ];
    assert_eq!(names, expected);
    for tool in tools {
        assert_eq!(tool["inputSchema"]["type"], "object");
        assert!(tool["description"].as_str().unwrap().len() > 20);
    }
}

#[test]
fn ping_returns_empty_result() {
    let mut folio = Folio::started();
    assert_eq!(folio.request("ping", json!({}))["result"], json!({}));
}

#[test]
fn notifications_and_client_replies_get_no_reply() {
    let mut folio = Folio::start();
    folio.send_raw(r#"{"jsonrpc":"2.0","method":"notifications/initialized"}"#);
    folio.send_raw(r#"{"jsonrpc":"2.0","method":"notifications/cancelled","params":{"requestId":1}}"#);
    folio.send_raw(r#"{"jsonrpc":"2.0","method":"no/such/thing"}"#);
    folio.send_raw(r#"{"jsonrpc":"2.0","id":"x","result":{}}"#);
    folio.send_raw("");
    let reply = folio.request("ping", json!({}));
    assert_eq!(reply["result"], json!({}));
}

#[test]
fn unknown_method_is_an_error() {
    let mut folio = Folio::started();
    let reply = folio.request("resources/list", json!({}));
    assert_eq!(reply["error"]["code"], -32601);
}

#[test]
fn malformed_json_is_a_parse_error() {
    let mut folio = Folio::started();
    folio.send_raw("{this is not json");
    let reply = folio.read();
    assert_eq!(reply["error"]["code"], -32700);
    assert!(reply["id"].is_null());
    assert_eq!(folio.request("ping", json!({}))["result"], json!({}));
}

#[test]
fn batches_are_refused() {
    let mut folio = Folio::started();
    folio.send_raw(r#"[{"jsonrpc":"2.0","id":1,"method":"ping"}]"#);
    assert_eq!(folio.read()["error"]["code"], -32600);
}

#[test]
fn huge_line_is_refused_and_server_keeps_going() {
    let mut folio = Folio::started();
    let huge = format!(r#"{{"jsonrpc":"2.0","id":1,"method":"ping","params":{{"pad":"{}"}}}}"#, "a".repeat(9 * 1024 * 1024));
    folio.send_raw(&huge);
    let reply = folio.read();
    assert_eq!(reply["error"]["code"], -32600);
    assert!(reply["error"]["message"].as_str().unwrap().contains("8 MB"));
    assert_eq!(folio.request("ping", json!({}))["result"], json!({}));
}

#[test]
fn unknown_tool_is_an_invalid_params_error() {
    let mut folio = Folio::started();
    let reply = folio.request("tools/call", json!({"name": "delete_everything", "arguments": {}}));
    assert_eq!(reply["error"]["code"], -32602);
}
