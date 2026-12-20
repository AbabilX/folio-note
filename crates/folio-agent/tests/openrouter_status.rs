use folio_agent::{Transport, find_spec, openrouter_key_file, status_of};
use std::path::PathBuf;

fn data_dir(name: &str) -> PathBuf {
    let dir = std::env::temp_dir().join(format!("folio-agent-or-{name}-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(dir.join("agent-secrets")).unwrap();
    dir
}

#[test]
fn openrouter_needs_only_a_saved_key() {
    let dir = data_dir("status");
    let spec = find_spec("openrouter").unwrap();
    let before = status_of(spec, &dir.join("agent-secrets"), "");
    assert_eq!(before.transport, Transport::OpenRouter);
    assert!(before.found);
    assert!(!before.ready);
    assert_eq!(before.signed_in, Some(false));
    assert!(before.problem.unwrap().contains("API key"));
    openrouter_key_file(&dir).save_key("sk-or-v1-abcdefgh12345678").unwrap();
    let after = status_of(spec, &dir.join("agent-secrets"), "");
    assert!(after.ready);
    assert_eq!(after.signed_in, Some(true));
    assert_eq!(after.problem, None);
    let json = serde_json::to_string(&after).unwrap();
    assert!(!json.contains("abcdefgh"), "{json}");
}
