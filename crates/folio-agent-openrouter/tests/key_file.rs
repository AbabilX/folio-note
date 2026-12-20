use folio_agent_openrouter::{KeyFile, OPENROUTER_FILE, check_key_text, last_four};
use std::path::PathBuf;

fn temp_dir(name: &str) -> PathBuf {
    let dir = std::env::temp_dir().join(format!("folio-or-key-{name}-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    dir
}

#[test]
fn a_missing_file_means_no_key() {
    let dir = temp_dir("missing");
    let file = KeyFile::in_data_dir(&dir);
    assert_eq!(file.path(), dir.join(OPENROUTER_FILE));
    assert!(file.load().api_key.is_empty());
    let status = file.status();
    assert!(!status.set);
    assert_eq!(status.last4, "");
}

#[test]
fn saving_keeps_the_key_and_the_status_only_shows_the_last_four() {
    let dir = temp_dir("save");
    let file = KeyFile::in_data_dir(&dir);
    file.save_key("  sk-or-v1-abcdef1234567890wxyz  ").unwrap();
    assert_eq!(file.load().api_key, "sk-or-v1-abcdef1234567890wxyz");
    let status = file.status();
    assert!(status.set);
    assert_eq!(status.last4, "wxyz");
    let json = serde_json::to_string(&status).unwrap();
    assert!(!json.contains("abcdef"), "{json}");
}

#[cfg(unix)]
#[test]
fn the_file_is_readable_only_by_the_owner() {
    use std::os::unix::fs::PermissionsExt;
    let dir = temp_dir("mode");
    let file = KeyFile::in_data_dir(&dir);
    file.save_key("sk-or-v1-0000000000001111").unwrap();
    let mode = std::fs::metadata(file.path()).unwrap().permissions().mode() & 0o777;
    assert_eq!(mode, 0o600);
    file.save_model("openai/gpt-5").unwrap();
    let mode = std::fs::metadata(file.path()).unwrap().permissions().mode() & 0o777;
    assert_eq!(mode, 0o600);
}

#[test]
fn the_model_and_key_are_saved_separately() {
    let dir = temp_dir("model");
    let file = KeyFile::in_data_dir(&dir);
    file.save_model("anthropic/claude-sonnet-4.5").unwrap();
    file.save_key("sk-or-v1-aaaaaaaaaaaa9999").unwrap();
    let saved = file.load();
    assert_eq!(saved.model, "anthropic/claude-sonnet-4.5");
    assert_eq!(saved.api_key, "sk-or-v1-aaaaaaaaaaaa9999");
    assert_eq!(file.status().model, "anthropic/claude-sonnet-4.5");
}

#[test]
fn removing_the_key_keeps_the_model() {
    let dir = temp_dir("clear");
    let file = KeyFile::in_data_dir(&dir);
    file.save_key("sk-or-v1-aaaaaaaaaaaa9999").unwrap();
    file.save_model("openai/gpt-5").unwrap();
    file.clear_key().unwrap();
    let saved = file.load();
    assert!(saved.api_key.is_empty());
    assert_eq!(saved.model, "openai/gpt-5");
    assert!(!std::fs::read_to_string(file.path()).unwrap().contains("aaaa"));
}

#[test]
fn a_broken_file_reads_as_empty() {
    let dir = temp_dir("broken");
    std::fs::write(dir.join(OPENROUTER_FILE), "{not json").unwrap();
    assert!(KeyFile::in_data_dir(&dir).load().api_key.is_empty());
}

#[test]
fn key_text_must_be_one_plain_line() {
    assert!(check_key_text("sk-or-v1-abc123").is_ok());
    assert!(check_key_text("").is_err());
    assert!(check_key_text("sk-or two").is_err());
    assert!(check_key_text("sk-or\nv1").is_err());
    assert!(check_key_text("sk-ör-v1").is_err());
    assert!(check_key_text(&"a".repeat(600)).is_err());
}

#[test]
fn last_four_never_shows_short_keys_whole() {
    assert_eq!(last_four("sk-or-v1-abcd1234"), "1234");
    assert_eq!(last_four("abc"), "");
    assert_eq!(last_four(""), "");
}
