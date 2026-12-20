use folio_agent_protocol::*;
use serde_json::json;

#[test]
fn a_checkpoint_event_carries_the_backend_marker() {
    let value = serde_json::to_value(AgentEvent::Checkpoint { id: "abc".into() }).unwrap();
    assert_eq!(value, json!({ "type": "checkpoint", "id": "abc" }));
    let back: AgentEvent = serde_json::from_value(value).unwrap();
    assert_eq!(back, AgentEvent::Checkpoint { id: "abc".into() });
}

#[test]
fn a_rewind_is_fresh_or_to_a_checkpoint() {
    let fresh: Rewind = serde_json::from_value(json!({ "type": "fresh" })).unwrap();
    assert_eq!(fresh, Rewind::Fresh);
    let to: Rewind = serde_json::from_value(json!({ "type": "to", "session_id": "s-1", "checkpoint": "c-1" })).unwrap();
    assert_eq!(to, Rewind::To { session_id: "s-1".into(), checkpoint: "c-1".into() });
}

#[test]
fn rewind_ids_must_be_plain_short_tokens() {
    assert!(is_rewind_id("0b7c2f1e-6c1d-4a8e-9a43-1f2d3c4b5a69"));
    assert!(is_rewind_id("or-00ff:t-12_ab"));
    assert!(!is_rewind_id(""));
    assert!(!is_rewind_id("../../etc/passwd"));
    assert!(!is_rewind_id("a b"));
    assert!(!is_rewind_id(&"a".repeat(129)));
    assert!(Rewind::To { session_id: "s".into(), checkpoint: "c".into() }.check().is_ok());
    assert!(Rewind::To { session_id: "s/..".into(), checkpoint: "c".into() }.check().is_err());
    assert!(Rewind::Fresh.check().is_ok());
}

#[test]
fn the_helper_start_carries_an_optional_fork_point() {
    let old: HelperStart = serde_json::from_value(json!({ "cwd": "/w", "claude_path": "/c", "mcp_servers": [], "system_prompt": "p" })).unwrap();
    assert_eq!(old.fork_at, None);
    let value = serde_json::to_value(HelperStart { fork_at: Some("u1".into()), ..old.clone() }).unwrap();
    assert_eq!(value["fork_at"], "u1");
    assert!(serde_json::to_value(old).unwrap().get("fork_at").is_none());
}
