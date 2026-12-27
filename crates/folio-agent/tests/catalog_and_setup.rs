use folio_agent::*;
use std::path::{Path, PathBuf};

#[test]
fn every_agent_is_listed() {
    let ids: Vec<&str> = CATALOG.iter().map(|spec| spec.id).collect();
    assert_eq!(ids, ["claude", "gemini", "openrouter", "chatgpt"]);
    assert_eq!(find_spec("openrouter").unwrap().transport, Transport::OpenRouter);
    assert_eq!(find_spec("openrouter").unwrap().name, "OpenRouter");
    assert_eq!((find_spec("chatgpt").unwrap().name, find_spec("chatgpt").unwrap().transport), ("ChatGPT", Transport::ChatGpt));
    assert!(find_spec("chatgpt").unwrap().install.is_empty());
    assert_eq!(find_spec("gemini").unwrap().program, "agy");
    assert_eq!(find_spec("gemini").unwrap().name, "Antigravity");
    assert_eq!(find_spec("claude").unwrap().name, "Claude Code");
    assert_eq!(find_spec("gemini").unwrap().acp_args, ["acp"]);
    assert!(find_spec("gemini").unwrap().env_secrets.is_empty());
    assert_eq!(find_spec("claude").unwrap().transport, Transport::ClaudeSdk);
    assert!(find_spec("cursor").is_none());
    for spec in CATALOG.iter().filter(|spec| !spec.program.is_empty()) {
        assert!(spec.install.iter().filter(|hint| hint.recommended).count() == 1, "{}", spec.id);
        assert!(spec.env_secrets.iter().all(|name| is_secret_name(name)));
    }
}

#[test]
fn search_dirs_add_common_places_once() {
    let dirs = search_dirs(Some("/usr/bin:/opt/homebrew/bin"), Some(Path::new("/Users/me")));
    assert_eq!(dirs[0], PathBuf::from("/usr/bin"));
    assert!(dirs.contains(&PathBuf::from("/Users/me/.local/bin")));
    assert!(dirs.contains(&PathBuf::from("/Users/me/.bun/bin")));
    assert_eq!(dirs.iter().filter(|dir| **dir == PathBuf::from("/opt/homebrew/bin")).count(), 1);
    assert!(search_dirs(None, None).iter().all(|dir| dir.is_absolute()));
}

#[cfg(unix)]
#[test]
fn finds_only_executable_files() {
    use std::os::unix::fs::PermissionsExt;
    let dir = std::env::temp_dir().join(format!("folio-agent-detect-{}", std::process::id()));
    std::fs::create_dir_all(&dir).unwrap();
    std::fs::write(dir.join("claude"), "#!/bin/sh\n").unwrap();
    std::fs::write(dir.join("gemini"), "plain").unwrap();
    std::fs::set_permissions(dir.join("claude"), std::fs::Permissions::from_mode(0o755)).unwrap();
    let dirs = vec![dir.clone()];
    assert_eq!(find_in(&dirs, "claude"), Some(dir.join("claude")));
    assert_eq!(find_in(&dirs, "gemini"), None);
    std::fs::remove_dir_all(&dir).unwrap();
}

#[test]
fn versions_read_the_first_line() {
    assert_eq!(first_version_line("\n2.1.345 (Claude Code)\nmore").as_deref(), Some("2.1.345 (Claude Code)"));
    assert_eq!(first_version_line("  "), None);
}

#[cfg(unix)]
#[test]
fn secrets_are_owner_only_and_feed_the_environment() {
    use std::os::unix::fs::PermissionsExt;
    let dir = std::env::temp_dir().join(format!("folio-agent-secrets-{}", std::process::id()));
    save_secret(&dir, "FOLIO_TEST_KEY", "  abc123  ").unwrap();
    assert_eq!(std::fs::metadata(&dir).unwrap().permissions().mode() & 0o777, 0o700);
    assert_eq!(std::fs::metadata(dir.join("env.FOLIO_TEST_KEY")).unwrap().permissions().mode() & 0o777, 0o600);
    assert_eq!(secret_env(&dir, &["FOLIO_TEST_KEY", "FOLIO_MISSING_KEY"]), vec![("FOLIO_TEST_KEY".to_string(), "abc123".to_string())]);
    assert!(is_secret_set(&dir, "FOLIO_TEST_KEY"));
    assert!(save_secret(&dir, "../x", "v").is_err());
    assert!(save_secret(&dir, "KEY", "two\nlines").is_err());
    clear_secret(&dir, "FOLIO_TEST_KEY").unwrap();
    assert!(!is_secret_set(&dir, "FOLIO_TEST_KEY"));
    std::fs::remove_dir_all(&dir).unwrap();
}

#[test]
fn helper_is_looked_for_in_the_bundle_then_the_repo() {
    let list = helper_path::helper_candidates(Some(Path::new("/App/Contents/MacOS")), Some(Path::new("/repo")));
    let tail: Vec<PathBuf> = list.into_iter().rev().take(4).collect();
    assert_eq!(tail[0], PathBuf::from("/repo/agent-helpers/claude/src/main.ts"));
    assert_eq!(tail[1], PathBuf::from("/repo/agent-helpers/claude/dist/folio-claude.mjs"));
    assert_eq!(tail[3], PathBuf::from("/App/Contents/MacOS/../Resources/agents/claude/folio-claude.mjs"));
}

#[test]
fn runtime_looks_for_bundled_bun_before_path() {
    let list = helper_path::runtime_candidates(Some(Path::new("/App/Contents/MacOS")));
    let bun = format!("bun{}", std::env::consts::EXE_SUFFIX);
    let mac_resources = PathBuf::from("/App/Contents/MacOS/../Resources/runtime").join(&bun);
    let win_resources = PathBuf::from("/App/Contents/MacOS/runtime").join(&bun);
    let mac_pos = list.iter().position(|path| *path == mac_resources).unwrap();
    let win_pos = list.iter().position(|path| *path == win_resources).unwrap();
    assert!(mac_pos < win_pos);
}

#[test]
fn acp_sessions_get_folio_mcp_and_the_prompt() {
    let request = SessionRequest {
        agent_id: "gemini".into(),
        data_dir: "/data".into(),
        work_dir: "/work".into(),
        mcp_path: "/bin/folio-mcp".into(),
        secrets_dir: "/s".into(),
        resume: Some("s9".into()),
        rewind_at: None,
        access: folio_agent_protocol::SharedAccess::default(),
    };
    let config = acp_config(find_spec("gemini").unwrap(), &request, "/bin/agy".into(), vec![]);
    assert_eq!(config.launch.args, ["acp"]);
    assert_eq!(config.auth_method, None);
    assert_eq!(config.mcp_servers[0], folio_mcp_server(Path::new("/bin/folio-mcp"), Path::new("/data")));
    assert!(config.system_prompt.contains("Folio Note"));
    assert_eq!(config.resume.as_deref(), Some("s9"));
    let rewind = SessionRequest { rewind_at: Some("c1".into()), ..request.clone() };
    let refused = start_session(&rewind, std::sync::Arc::new(|_| {})).err().expect("ACP cannot rewind");
    assert!(refused.contains("rewind"), "{refused}");
    assert!(start_session(&SessionRequest { agent_id: "nope".into(), ..request }, std::sync::Arc::new(|_| {})).is_err());
}

#[test]
fn windows_and_unix_catalog_commands_match_platform() {
    let gemini = find_spec("gemini").unwrap();
    let claude = find_spec("claude").unwrap();

    let win_gemini = gemini.install_for(Platform::Windows);
    assert!(win_gemini.iter().any(|hint| hint.recommended && hint.command.contains("irm https://antigravity.google/cli/install.ps1 | iex")));
    assert!(!win_gemini.iter().any(|hint| hint.command.contains("curl ") || hint.command.contains("brew ")));
    assert!(gemini.setup_for(Platform::Windows).contains("PowerShell"));

    let win_claude = claude.install_for(Platform::Windows);
    assert!(win_claude.iter().any(|hint| hint.recommended && hint.command.contains("irm https://claude.ai/install.ps1 | iex")));
    assert!(!win_claude.iter().any(|hint| hint.command.contains("install.sh") || hint.command.contains("brew ")));
    assert!(claude.setup_for(Platform::Windows).contains("PowerShell"));

    let unix_gemini = gemini.install_for(Platform::Unix);
    assert!(unix_gemini.iter().any(|hint| hint.recommended && hint.command.contains("install.sh | bash")));
    assert!(unix_gemini.iter().filter(|hint| hint.recommended).count() == 1);
    assert!(gemini.setup_for(Platform::Unix).contains("Terminal"));
}

#[test]
fn windows_search_dirs_include_agy_and_npm_paths() {
    let dirs = search_dirs_for(
        Some("/usr/bin"),
        Some(Path::new("/Users/me")),
        Some(Path::new("/Users/me/AppData/Local")),
        Some(Path::new("/Users/me/AppData/Roaming")),
    );
    assert!(dirs.contains(&PathBuf::from("/Users/me/AppData/Local/agy/bin")));
    assert!(dirs.contains(&PathBuf::from("/Users/me/AppData/Local/Programs")));
    assert!(dirs.contains(&PathBuf::from("/Users/me/AppData/Roaming/npm")));
}

#[test]
fn install_plan_only_allows_known_agents() {
    let win_plan = install_plan_for("gemini", Platform::Windows).unwrap();
    assert!(win_plan.args.iter().any(|arg| arg == "Bypass"));
    assert!(win_plan.args.iter().any(|arg| arg.contains("antigravity.google/cli/install.ps1")));

    let unix_plan = install_plan_for("claude", Platform::Unix).unwrap();
    assert_eq!(unix_plan.program, PathBuf::from("/bin/bash"));
    assert!(unix_plan.args.iter().any(|arg| arg.contains("claude.ai/install.sh")));

    assert!(install_plan_for("rm -rf /", Platform::Unix).is_none());
    assert!(install_plan_for("unknown", Platform::Windows).is_none());
    assert!(install_agent("unknown", Path::new("/tmp")).is_err());
}

#[test]
fn auth_status_parsers_handle_signed_in_out_and_unknown() {
    assert_eq!(parse_agy_login_status(Some(0), "Signed in as user@example.com", ""), Some(true));
    assert_eq!(parse_agy_login_status(Some(1), "Not signed in.", ""), Some(false));
    assert_eq!(parse_agy_login_status(Some(2), "", "flag provided but not defined: --status\nUsage: agy login"), None);

    assert_eq!(parse_claude_auth_status(r#"{"loggedIn": true, "email": "a@b.com"}"#), Some(true));
    assert_eq!(parse_claude_auth_status(r#"{"loggedIn": false}"#), Some(false));
    assert_eq!(parse_claude_auth_status("not json"), None);

    assert_eq!(sign_in_args("gemini"), Some(&["login"][..]));
    assert_eq!(sign_in_args("claude"), Some(&["auth", "login"][..]));
    assert_eq!(sign_in_args("other"), None);
}

#[test]
fn friendly_install_error_strips_ansi_and_explains_network_failures() {
    assert_eq!(strip_ansi("\x1b[31mError:\x1b[0m failed"), "Error: failed");
    let offline = friendly_install_error("Antigravity", "curl: (6) Could not resolve host: antigravity.google", "");
    assert!(offline.contains("internet connection"));
    let policy = friendly_install_error("Claude Code", "running scripts is disabled on this system", "");
    assert!(policy.contains("PowerShell"));
}
