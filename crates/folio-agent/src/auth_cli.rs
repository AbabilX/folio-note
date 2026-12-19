use crate::catalog::{AgentSpec, find_spec};
use crate::detect::{child_path_env, find_program};
use crate::process_util::{clean_last_line, run_command_with_timeout};
use crate::status::{AgentStatus, status_of};
use std::collections::HashSet;
use std::path::Path;
use std::process::Command;
use std::sync::{Mutex, OnceLock};
use std::time::Duration;

const STATUS_TIMEOUT: Duration = Duration::from_secs(4);
const SIGN_IN_TIMEOUT: Duration = Duration::from_secs(300);
const STATUS_OUTPUT_LIMIT: usize = 8 * 1024;
const SIGN_IN_OUTPUT_LIMIT: usize = 16 * 1024;

fn active_sign_ins() -> &'static Mutex<HashSet<String>> {
    static LOCK: OnceLock<Mutex<HashSet<String>>> = OnceLock::new();
    LOCK.get_or_init(|| Mutex::new(HashSet::new()))
}

struct SignInGuard {
    id: String,
}

impl SignInGuard {
    fn acquire(id: &str) -> Result<Self, String> {
        let mut set = active_sign_ins().lock().map_err(|_| "Sign-in is busy, please try again.".to_string())?;
        if !set.insert(id.to_string()) {
            return Err("Sign-in is already open in your browser.".into());
        }
        Ok(Self { id: id.to_string() })
    }
}

impl Drop for SignInGuard {
    fn drop(&mut self) {
        if let Ok(mut set) = active_sign_ins().lock() {
            set.remove(&self.id);
        }
    }
}

/// Parses `agy login --status` defensively: returns None when an older CLI does not support the flag.
pub fn parse_agy_login_status(code: Option<i32>, stdout: &str, stderr: &str) -> Option<bool> {
    if code == Some(0) {
        return Some(true);
    }
    let combined = format!("{stdout}\n{stderr}").to_ascii_lowercase();
    if combined.contains("unknown flag") || combined.contains("unknown command") || combined.contains("unrecognized") || combined.contains("usage:") {
        return None;
    }
    if code == Some(1)
        || combined.contains("not signed in")
        || combined.contains("not logged in")
        || combined.contains("no active")
        || combined.contains("sign in")
    {
        return Some(false);
    }
    None
}

/// Parses `claude auth status` JSON output defensively: returns None for older CLIs without JSON status.
pub fn parse_claude_auth_status(stdout: &str) -> Option<bool> {
    let value: serde_json::Value = serde_json::from_str(stdout.trim()).ok()?;
    value.get("loggedIn").and_then(serde_json::Value::as_bool)
}

pub fn check_signed_in(spec: &AgentSpec, program: &Path, path_env: &str) -> Option<bool> {
    let args: &[&str] = match spec.id {
        "gemini" => &["login", "--status"],
        "claude" => &["auth", "status"],
        _ => return None,
    };
    let mut command = Command::new(program);
    command.args(args).env("PATH", path_env);
    let output = run_command_with_timeout(&mut command, STATUS_TIMEOUT, STATUS_OUTPUT_LIMIT).ok()?;
    match spec.id {
        "gemini" => parse_agy_login_status(output.code, &output.stdout, &output.stderr),
        "claude" => parse_claude_auth_status(&output.stdout),
        _ => None,
    }
}

pub fn sign_in_args(agent_id: &str) -> Option<&'static [&'static str]> {
    match agent_id {
        "gemini" => Some(&["login"]),
        "claude" => Some(&["auth", "login"]),
        _ => None,
    }
}

/// Runs the agent's native browser sign-in flow silently (no console window on Windows).
pub fn sign_in_agent(agent_id: &str, secrets_dir: &Path) -> Result<AgentStatus, String> {
    let spec = find_spec(agent_id).ok_or_else(|| format!("Unknown agent: {agent_id}"))?;
    let args = sign_in_args(spec.id).ok_or_else(|| format!("Browser sign-in is not available for {}.", spec.name))?;
    let program = find_program(spec.program).ok_or_else(|| format!("{} is not installed yet.", spec.name))?;
    let _guard = SignInGuard::acquire(spec.id)?;

    let path_env = child_path_env();
    let mut command = Command::new(&program);
    command.args(args).env("PATH", &path_env);
    let output = run_command_with_timeout(&mut command, SIGN_IN_TIMEOUT, SIGN_IN_OUTPUT_LIMIT).map_err(|error| {
        if error.contains("timed out") {
            format!("{} sign-in timed out. Complete sign-in in your browser, or try again.", spec.name)
        } else {
            format!("Could not start {} sign-in: {error}", spec.name)
        }
    })?;

    if !output.success {
        let detail = clean_last_line(&output.stderr, 200);
        let detail = if detail.is_empty() { clean_last_line(&output.stdout, 200) } else { detail };
        return Err(if detail.is_empty() {
            format!("{} sign-in was cancelled or did not complete. Try again.", spec.name)
        } else {
            format!("{} sign-in failed: {detail}", spec.name)
        });
    }

    Ok(status_of(spec, secrets_dir, &path_env))
}
