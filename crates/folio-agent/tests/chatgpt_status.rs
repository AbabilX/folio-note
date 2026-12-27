use folio_agent::{SessionRequest, Transport, find_spec, start_session, status_of};
use folio_agent_protocol::SharedAccess;
use std::path::{Path, PathBuf};
use std::sync::Arc;

fn data_dir(name: &str) -> PathBuf {
    let dir = std::env::temp_dir().join(format!("folio-agent-gpt-{name}-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(dir.join("agent-secrets")).unwrap();
    dir
}

fn save(dir: &Path, refresh_token: &str, ended: bool) {
    let account = serde_json::json!({ "client_id": "oaiapp_1", "refresh_token": refresh_token, "access_token": "secret-access", "scopes": ["chatgpt.tokens.use.direct"], "ended": ended });
    std::fs::write(dir.join("chatgpt.json"), serde_json::json!({ "account": account }).to_string()).unwrap();
}

#[test]
fn chatgpt_is_ready_only_with_a_saved_sign_in() {
    let dir = data_dir("status");
    let status = || status_of(find_spec("chatgpt").unwrap(), &dir.join("agent-secrets"), "");
    let before = status();
    assert_eq!((before.transport, before.found, before.ready, before.signed_in), (Transport::ChatGpt, true, false, Some(false)));
    assert!(before.problem.unwrap().contains("Continue with ChatGPT"));
    save(&dir, "secret-refresh", false);
    let after = status();
    assert_eq!((after.ready, after.signed_in, after.problem.clone()), (true, Some(true), None));
    assert!(!serde_json::to_string(&after).unwrap().contains("secret-"));
    save(&dir, "", true);
    let ended = status();
    assert_eq!((ended.ready, ended.signed_in), (false, Some(false)));
    assert!(ended.problem.unwrap().contains("Sign in again"));
}

#[test]
fn a_session_does_not_start_signed_out() {
    let dir = data_dir("start");
    let request = SessionRequest {
        agent_id: "chatgpt".into(),
        data_dir: dir.clone(),
        work_dir: dir.clone(),
        mcp_path: "/missing/folio-mcp".into(),
        secrets_dir: dir.join("agent-secrets"),
        resume: None,
        rewind_at: None,
        access: SharedAccess::default(),
    };
    assert!(start_session(&request, Arc::new(|_| {})).err().unwrap().contains("Sign in"));
}
