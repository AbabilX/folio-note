mod common;

use common::Folio;
use folio_agent_protocol::{AccessMode, FOLIO_READ_TOOLS, FOLIO_WRITE_TOOLS, PLAN_REASON, ToolDecision, decide_tool, folio_tool_name};
use serde_json::json;
use std::collections::BTreeSet;

const HELPER_TOOLS: &str = include_str!("../../../agent-helpers/claude/src/tools.ts");
const PANEL_STEPS: &str = include_str!("../../../src/features/agent-panel/model/steps.ts");

fn server_tools(read_only: bool) -> BTreeSet<String> {
    let reply = Folio::started().request("tools/list", json!({}));
    let tools = reply["result"]["tools"].as_array().unwrap().clone();
    let wanted = tools.iter().filter(|tool| tool["annotations"]["readOnlyHint"] == read_only);
    wanted.map(|tool| tool["name"].as_str().unwrap().to_string()).collect()
}

fn names(list: &[&str]) -> BTreeSet<String> {
    list.iter().map(|name| name.to_string()).collect()
}

fn typescript_list(source: &str, name: &str) -> BTreeSet<String> {
    let start = source.find(&format!("const {name} = [")).unwrap_or_else(|| panic!("{name} is missing"));
    let list = &source[start..start + source[start..].find("];").unwrap()];
    list.split('"').skip(1).step_by(2).map(str::to_string).collect()
}

#[test]
fn the_access_rules_know_every_tool_of_the_server() {
    assert_eq!(names(&FOLIO_READ_TOOLS), server_tools(true));
    assert_eq!(names(&FOLIO_WRITE_TOOLS), server_tools(false));
}

#[test]
fn the_claude_helper_and_the_panel_know_them_too() {
    assert_eq!(typescript_list(HELPER_TOOLS, "FOLIO_READ_TOOLS"), server_tools(true));
    assert_eq!(typescript_list(PANEL_STEPS, "WRITE_TOOLS"), server_tools(false));
}

#[test]
fn plan_mode_denies_every_write_whatever_kind_the_agent_reports() {
    for tool in server_tools(false) {
        let named = folio_tool_name(&format!("folio/{tool}"));
        assert_eq!(named, Some(tool.as_str()));
        for kind in ["read", "think", "other", "edit"] {
            assert_eq!(decide_tool(AccessMode::Plan, kind, named, None), ToolDecision::Deny(PLAN_REASON), "{tool} as {kind}");
        }
    }
}
