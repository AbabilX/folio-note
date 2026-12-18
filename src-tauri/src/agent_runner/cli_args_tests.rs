use super::*;
use std::path::PathBuf;

fn request(agent: AgentKind, allow_writes: bool) -> RunRequest {
    RunRequest {
        thread_id: "t1".into(),
        agent,
        prompt: "--help; rm -rf ~".into(),
        model: "sonnet".into(),
        effort: "high".into(),
        allow_writes,
        session_id: String::new(),
    }
}

fn value_after<'a>(args: &'a [String], flag: &str) -> Option<&'a str> {
    let position = args.iter().position(|arg| arg == flag)?;
    args.get(position + 1).map(String::as_str)
}

#[test]
fn claude_prompt_comes_last_after_the_end_of_options() {
    let args = claude_args(&request(AgentKind::Claude, false), &PathBuf::from("/x/mcp.json"));
    assert_eq!(args[0], "-p");
    assert_eq!(args[args.len() - 2], "--");
    assert_eq!(args[args.len() - 1], "--help; rm -rf ~");
    assert_eq!(value_after(&args, "--mcp-config"), Some("/x/mcp.json"));
    assert_eq!(value_after(&args, "--tools"), Some(""));
    assert!(args.contains(&"--strict-mcp-config".to_string()));
}

#[test]
fn claude_read_only_allows_read_tools_and_blocks_writes() {
    let args = claude_args(&request(AgentKind::Claude, false), &PathBuf::from("/m"));
    assert!(args.contains(&"mcp__cairn__read_page".to_string()));
    let disallowed = args.iter().position(|arg| arg == "--disallowedTools").unwrap();
    let allowed = args.iter().position(|arg| arg == "--allowedTools").unwrap();
    let create = args.iter().position(|arg| arg == "mcp__cairn__create_page").unwrap();
    assert!(create > disallowed && allowed < disallowed);
    assert!(args.contains(&"Bash".to_string()));
}

#[test]
fn claude_writes_allowed_lists_every_tool_once() {
    let args = claude_args(&request(AgentKind::Claude, true), &PathBuf::from("/m"));
    let cairn: Vec<&String> = args.iter().filter(|arg| arg.starts_with("mcp__cairn__")).collect();
    assert_eq!(cairn.len(), 12);
    assert_eq!(value_after(&args, "--model"), Some("sonnet"));
    assert_eq!(value_after(&args, "--effort"), Some("high"));
}

#[test]
fn default_model_unknown_effort_and_bad_session_are_left_out() {
    let mut run = request(AgentKind::Claude, false);
    run.model = "default".into();
    run.effort = "turbo".into();
    run.session_id = "--dangerously-skip-permissions".into();
    let args = claude_args(&run, &PathBuf::from("/m"));
    assert!(!args.contains(&"--model".to_string()));
    assert!(!args.contains(&"--effort".to_string()));
    assert!(!args.contains(&"--resume".to_string()));
}

#[test]
fn session_resumes_when_it_is_a_plain_id() {
    let mut run = request(AgentKind::Gemini, false);
    run.session_id = "aaaaaaaa-bbbb-cccc".into();
    let args = gemini_args(&run, &PathBuf::from("/p.toml"));
    assert_eq!(value_after(&args, "--resume"), Some("aaaaaaaa-bbbb-cccc"));
}

#[test]
fn gemini_never_runs_in_yolo_and_uses_the_policy() {
    let args = gemini_args(&request(AgentKind::Gemini, true), &PathBuf::from("/p.toml"));
    assert_eq!(args[0], "--prompt=--help; rm -rf ~");
    assert_eq!(value_after(&args, "--approval-mode"), Some("default"));
    assert_eq!(value_after(&args, "--admin-policy"), Some("/p.toml"));
    assert_eq!(value_after(&args, "--allowed-mcp-server-names"), Some("cairn"));
    assert!(!args.iter().any(|arg| arg == "--yolo" || arg == "yolo"));
}

#[test]
fn safe_words() {
    assert!(is_safe_word("gemini-2.5-pro"));
    assert!(!is_safe_word("a b"));
    assert!(!is_safe_word("-x"));
    assert!(!is_safe_word(""));
}

#[test]
fn claude_appends_the_cairn_prompt_without_replacing_its_own() {
    let args = claude_args(&request(AgentKind::Claude, false), &PathBuf::from("/m"));
    assert_eq!(value_after(&args, "--append-system-prompt"), Some(CAIRN_SYSTEM_PROMPT));
    assert!(!args.contains(&"--system-prompt".to_string()));
    let flag = args.iter().position(|arg| arg == "--append-system-prompt").unwrap();
    let end = args.iter().position(|arg| arg == "--").unwrap();
    assert!(flag < end);
}

#[test]
fn gemini_gets_its_prompt_from_the_context_file_not_a_flag() {
    let args = gemini_args(&request(AgentKind::Gemini, false), &PathBuf::from("/p.toml"));
    assert!(!args.iter().any(|arg| arg.contains("system-prompt")));
}
