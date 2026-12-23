use folio_agent_protocol::{ACCESS_MODES, AUTO_BLOCKED_REASON, AccessMode, PLAN_REASON, SharedAccess, ToolDecision, decide_tool};
use serde_json::json;

#[test]
fn modes_keep_their_wire_names_and_order() {
    let names: Vec<String> = ACCESS_MODES.iter().map(|mode| serde_json::to_value(mode).unwrap().as_str().unwrap().to_string()).collect();
    assert_eq!(names, ["auto", "manual", "accept_edits", "plan", "bypass"]);
    assert_eq!(AccessMode::default(), AccessMode::Manual);
    let read: AccessMode = serde_json::from_value(json!("accept_edits")).unwrap();
    assert_eq!(read, AccessMode::AcceptEdits);
    assert!(serde_json::from_value::<AccessMode>(json!("yolo")).is_err());
}

#[test]
fn shared_access_is_seen_by_every_clone() {
    let access = SharedAccess::new(AccessMode::Plan);
    let other = access.clone();
    other.set_mode(AccessMode::Bypass);
    assert_eq!(access.mode(), AccessMode::Bypass);
    for mode in ACCESS_MODES {
        access.set_mode(mode);
        assert_eq!(other.mode(), mode);
    }
}

#[test]
fn folio_reads_are_allowed_in_every_mode() {
    for mode in ACCESS_MODES {
        assert_eq!(decide_tool(mode, "read", Some("read_page"), None), ToolDecision::Allow);
    }
}

#[test]
fn folio_writes_follow_the_mode() {
    let edit = Some("update_page");
    assert_eq!(decide_tool(AccessMode::Manual, "edit", edit, None), ToolDecision::Ask);
    assert_eq!(decide_tool(AccessMode::AcceptEdits, "edit", edit, None), ToolDecision::Allow);
    assert_eq!(decide_tool(AccessMode::Auto, "edit", edit, None), ToolDecision::Allow);
    assert_eq!(decide_tool(AccessMode::Plan, "edit", edit, None), ToolDecision::Deny(PLAN_REASON));
    assert_eq!(decide_tool(AccessMode::Bypass, "edit", edit, None), ToolDecision::Allow);
    assert_eq!(decide_tool(AccessMode::AcceptEdits, "delete", Some("trash_node"), None), ToolDecision::Allow);
    assert_eq!(decide_tool(AccessMode::AcceptEdits, "edit", Some("attach_file"), None), ToolDecision::Ask);
    assert_eq!(decide_tool(AccessMode::Plan, "edit", Some("batch"), None), ToolDecision::Deny(PLAN_REASON));
}

#[test]
fn page_property_tools_follow_the_mode() {
    for mode in ACCESS_MODES {
        for tool in ["list_tags", "find_pages"] {
            assert_eq!(decide_tool(mode, "read", Some(tool), None), ToolDecision::Allow, "{tool}");
        }
    }
    let change = Some("set_properties");
    assert_eq!(decide_tool(AccessMode::Manual, "edit", change, None), ToolDecision::Ask);
    assert_eq!(decide_tool(AccessMode::AcceptEdits, "edit", change, None), ToolDecision::Allow);
    assert_eq!(decide_tool(AccessMode::Auto, "edit", change, None), ToolDecision::Allow);
    assert_eq!(decide_tool(AccessMode::Plan, "edit", change, None), ToolDecision::Deny(PLAN_REASON));
    assert_eq!(decide_tool(AccessMode::Bypass, "edit", change, None), ToolDecision::Allow);
}

#[test]
fn other_tools_follow_the_mode() {
    assert_eq!(decide_tool(AccessMode::Manual, "execute", None, None), ToolDecision::Ask);
    assert_eq!(decide_tool(AccessMode::Manual, "read", None, None), ToolDecision::Ask);
    assert_eq!(decide_tool(AccessMode::AcceptEdits, "edit", None, None), ToolDecision::Allow);
    assert_eq!(decide_tool(AccessMode::AcceptEdits, "read", None, None), ToolDecision::Allow);
    assert_eq!(decide_tool(AccessMode::AcceptEdits, "execute", None, None), ToolDecision::Ask);
    assert_eq!(decide_tool(AccessMode::Auto, "search", None, None), ToolDecision::Allow);
    assert_eq!(decide_tool(AccessMode::Auto, "execute", None, None), ToolDecision::Deny(AUTO_BLOCKED_REASON));
    assert_eq!(decide_tool(AccessMode::Auto, "fetch", None, None), ToolDecision::Deny(AUTO_BLOCKED_REASON));
    assert_eq!(decide_tool(AccessMode::Auto, "edit", None, None), ToolDecision::Deny(AUTO_BLOCKED_REASON));
    assert_eq!(decide_tool(AccessMode::Auto, "other", None, None), ToolDecision::Ask);
    assert_eq!(decide_tool(AccessMode::Plan, "read", None, None), ToolDecision::Allow);
    assert_eq!(decide_tool(AccessMode::Plan, "edit", None, None), ToolDecision::Deny(PLAN_REASON));
    assert_eq!(decide_tool(AccessMode::Plan, "execute", None, None), ToolDecision::Deny(PLAN_REASON));
    assert_eq!(decide_tool(AccessMode::Plan, "other", None, None), ToolDecision::Ask);
    assert_eq!(decide_tool(AccessMode::Bypass, "execute", None, None), ToolDecision::Allow);
}

#[test]
fn batches_are_allowed_only_when_every_call_is_safe() {
    let safe = json!({ "calls": [{ "tool": "create_folder" }, { "tool": "trash_node" }] });
    let risky = json!({ "calls": [{ "tool": "rename_node" }, { "tool": "attach_file" }] });
    assert_eq!(decide_tool(AccessMode::Auto, "edit", Some("batch"), Some(&safe)), ToolDecision::Allow);
    assert_eq!(decide_tool(AccessMode::Auto, "edit", Some("batch"), Some(&risky)), ToolDecision::Ask);
    assert_eq!(decide_tool(AccessMode::AcceptEdits, "edit", Some("batch"), None), ToolDecision::Ask);
}
