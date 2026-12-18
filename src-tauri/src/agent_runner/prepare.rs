use super::cli_args::{AgentKind, RunRequest, claude_args, gemini_args};
use super::config_files::{gemini_policy, mcp_servers_json, private_dir, write_private_file};
use super::events::AgentEvent;
use super::parse_claude::parse_claude_line;
use super::parse_gemini::parse_gemini_line;
use super::system_prompt::{CAIRN_SYSTEM_PROMPT, GEMINI_CONTEXT_FILE};
use super::threads::is_thread_id;
use std::path::{Path, PathBuf};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

const MAX_PROMPT_CHARS: usize = 100_000;
const STALL_AFTER: Duration = Duration::from_secs(60);
const CLAUDE_STALLED: &str = "Claude Code did not answer. Run `claude` once in Terminal to sign in, then try again.";
const GEMINI_STALLED: &str = "Gemini is waiting for setup — run `gemini` once in Terminal, then try again.";

pub struct PreparedRun {
    pub program: PathBuf,
    pub args: Vec<String>,
    pub work_dir: PathBuf,
    pub cleanup: Vec<PathBuf>,
    pub parse: fn(&str) -> Vec<AgentEvent>,
    pub stall_after: Duration,
    pub stall_message: &'static str,
}

pub struct RunPaths<'a> {
    pub threads_dir: &'a Path,
    pub data_dir: &'a Path,
    pub mcp_path: &'a Path,
    pub cli_path: &'a Path,
}

pub fn check_request(request: &RunRequest) -> Result<(), String> {
    if !is_thread_id(&request.thread_id) {
        return Err("That thread id is not valid".into());
    }
    if request.prompt.trim().is_empty() {
        return Err("Write a message first".into());
    }
    if request.prompt.chars().count() > MAX_PROMPT_CHARS {
        return Err("This message is too long. Attach fewer pages.".into());
    }
    Ok(())
}

pub fn prepare(request: &RunRequest, paths: &RunPaths) -> Result<PreparedRun, String> {
    check_request(request)?;
    let work_dir = private_dir(&paths.threads_dir.join("work").join(&request.thread_id))?;
    let temp = private_dir(&std::env::temp_dir().join(format!("cairn-agent-{}-{}", request.thread_id, unique())))?;
    match request.agent {
        AgentKind::Claude => {
            let config = temp.join("mcp.json");
            write_private_file(&config, &mcp_servers_json(paths.mcp_path, paths.data_dir, false))?;
            Ok(PreparedRun {
                program: paths.cli_path.to_path_buf(),
                args: claude_args(request, &config),
                work_dir,
                cleanup: vec![temp],
                parse: parse_claude_line,
                stall_after: STALL_AFTER,
                stall_message: CLAUDE_STALLED,
            })
        }
        AgentKind::Gemini => {
            let settings = private_dir(&work_dir.join(".gemini"))?.join("settings.json");
            write_private_file(&settings, &mcp_servers_json(paths.mcp_path, paths.data_dir, true))?;
            let context = work_dir.join(GEMINI_CONTEXT_FILE);
            write_private_file(&context, CAIRN_SYSTEM_PROMPT)?;
            let policy = temp.join("policy.toml");
            write_private_file(&policy, &gemini_policy(request.allow_writes))?;
            Ok(PreparedRun {
                program: paths.cli_path.to_path_buf(),
                args: gemini_args(request, &policy),
                work_dir,
                cleanup: vec![temp, settings, context],
                parse: parse_gemini_line,
                stall_after: STALL_AFTER,
                stall_message: GEMINI_STALLED,
            })
        }
    }
}

pub fn clean_up(paths: &[PathBuf]) {
    for path in paths {
        let _ = if path.is_dir() { std::fs::remove_dir_all(path) } else { std::fs::remove_file(path) };
    }
}

fn unique() -> u128 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|time| time.as_nanos()).unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn request(agent: AgentKind) -> RunRequest {
        RunRequest {
            thread_id: "prep-test".into(),
            agent,
            prompt: "hello".into(),
            model: "default".into(),
            effort: String::new(),
            allow_writes: false,
            session_id: String::new(),
        }
    }

    #[test]
    fn bad_requests_are_refused() {
        let mut run = request(AgentKind::Claude);
        run.prompt = "  ".into();
        assert!(check_request(&run).is_err());
        run.prompt = "hi".into();
        run.thread_id = "../x".into();
        assert!(check_request(&run).is_err());
    }

    #[test]
    fn gemini_writes_settings_and_policy_then_cleans_up() {
        let root = std::env::temp_dir().join(format!("cairn-prep-{}", std::process::id()));
        let paths = RunPaths {
            threads_dir: &root,
            data_dir: Path::new("/data"),
            mcp_path: Path::new("/bin/cairn-mcp"),
            cli_path: Path::new("/bin/gemini"),
        };
        let run = prepare(&request(AgentKind::Gemini), &paths).unwrap();
        let settings = run.work_dir.join(".gemini/settings.json");
        assert!(std::fs::read_to_string(&settings).unwrap().contains("/bin/cairn-mcp"));
        assert!(run.args.iter().any(|arg| arg.ends_with("policy.toml")));
        let context = run.work_dir.join("GEMINI.md");
        assert!(std::fs::read_to_string(&context).unwrap().contains("Cairn"));
        clean_up(&run.cleanup);
        assert!(!settings.exists());
        assert!(!context.exists());
        assert!(run.cleanup.iter().all(|path| !path.exists()));
        std::fs::remove_dir_all(&root).unwrap();
    }
}
