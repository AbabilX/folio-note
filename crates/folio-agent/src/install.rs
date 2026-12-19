use crate::catalog::{CURRENT_PLATFORM, Platform, find_spec};
use crate::detect::{child_path_env, find_program};
use crate::process_util::{clean_last_line, run_command_with_timeout};
use crate::status::{AgentStatus, status_of};
use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::{Mutex, OnceLock};
use std::time::Duration;

const INSTALL_TIMEOUT: Duration = Duration::from_secs(300);
const OUTPUT_LIMIT: usize = 16 * 1024;
const ERROR_LINE_LIMIT: usize = 220;

const AGY_SCRIPT_UNIX: &str = "curl -fsSL https://antigravity.google/cli/install.sh | bash";
const AGY_SCRIPT_WINDOWS: &str = "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; $ProgressPreference = 'SilentlyContinue'; irm https://antigravity.google/cli/install.ps1 | iex";
const CLAUDE_SCRIPT_UNIX: &str = "curl -fsSL https://claude.ai/install.sh | bash";
const CLAUDE_SCRIPT_WINDOWS: &str = "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; $ProgressPreference = 'SilentlyContinue'; irm https://claude.ai/install.ps1 | iex";

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct InstallPlan {
    pub program: PathBuf,
    pub args: Vec<String>,
}

fn active_installs() -> &'static Mutex<HashSet<String>> {
    static LOCK: OnceLock<Mutex<HashSet<String>>> = OnceLock::new();
    LOCK.get_or_init(|| Mutex::new(HashSet::new()))
}

struct InstallGuard {
    id: String,
}

impl InstallGuard {
    fn acquire(id: &str) -> Result<Self, String> {
        let mut set = active_installs().lock().map_err(|_| "Installer is busy, please try again.".to_string())?;
        if !set.insert(id.to_string()) {
            return Err("Already setting up this agent.".into());
        }
        Ok(Self { id: id.to_string() })
    }
}

impl Drop for InstallGuard {
    fn drop(&mut self) {
        if let Ok(mut set) = active_installs().lock() {
            set.remove(&self.id);
        }
    }
}

fn powershell_program() -> PathBuf {
    if let Some(root) = std::env::var_os("SystemRoot") {
        let canonical = PathBuf::from(root).join("System32\\WindowsPowerShell\\v1.0\\powershell.exe");
        if canonical.is_file() {
            return canonical;
        }
    }
    PathBuf::from("powershell.exe")
}

/// Maps only validated agent IDs to compile-time constant official installer commands.
pub fn install_plan_for(agent_id: &str, platform: Platform) -> Option<InstallPlan> {
    let script = match (agent_id, platform) {
        ("gemini", Platform::Windows) => AGY_SCRIPT_WINDOWS,
        ("gemini", Platform::Unix) => AGY_SCRIPT_UNIX,
        ("claude", Platform::Windows) => CLAUDE_SCRIPT_WINDOWS,
        ("claude", Platform::Unix) => CLAUDE_SCRIPT_UNIX,
        _ => return None,
    };
    match platform {
        Platform::Windows => Some(InstallPlan {
            program: powershell_program(),
            args: vec![
                "-NoProfile".into(),
                "-NonInteractive".into(),
                "-ExecutionPolicy".into(),
                "Bypass".into(),
                "-Command".into(),
                script.into(),
            ],
        }),
        Platform::Unix => Some(InstallPlan {
            program: PathBuf::from("/bin/bash"),
            args: vec!["-c".into(), script.into()],
        }),
    }
}

pub fn friendly_install_error(agent_name: &str, stderr: &str, stdout: &str) -> String {
    let detail = clean_last_line(stderr, ERROR_LINE_LIMIT);
    let detail = if detail.is_empty() { clean_last_line(stdout, ERROR_LINE_LIMIT) } else { detail };
    let lower = format!("{stderr}\n{stdout}").to_ascii_lowercase();
    if lower.contains("could not resolve host") || lower.contains("remote name could not be resolved") || lower.contains("no such host") || lower.contains("unable to connect") {
        return format!("Could not reach the download server for {agent_name}. Check your internet connection and try again.");
    }
    if lower.contains("execution policy") || lower.contains("running scripts is disabled") {
        return format!("Windows blocked the background script for {agent_name}. Use the manual PowerShell command below.");
    }
    if lower.contains("ssl") || lower.contains("tls") || lower.contains("certificate") {
        return format!("Secure download failed for {agent_name} (proxy or TLS issue). Try again or install manually below.");
    }
    if lower.contains("access is denied") || lower.contains("permission denied") {
        return format!("Permission denied while installing {agent_name}. Try installing manually below.");
    }
    if detail.is_empty() {
        format!("Could not finish setting up {agent_name}. Try again or install manually below.")
    } else {
        format!("{agent_name} setup failed: {detail}")
    }
}

pub fn install_agent(agent_id: &str, secrets_dir: &Path) -> Result<AgentStatus, String> {
    let spec = find_spec(agent_id).ok_or_else(|| format!("Unknown agent: {agent_id}"))?;
    let plan = install_plan_for(spec.id, CURRENT_PLATFORM).ok_or_else(|| format!("Automatic setup is not available for {}.", spec.name))?;
    let _guard = InstallGuard::acquire(spec.id)?;

    let mut command = Command::new(&plan.program);
    command.args(&plan.args).env("PATH", child_path_env());
    let output = run_command_with_timeout(&mut command, INSTALL_TIMEOUT, OUTPUT_LIMIT).map_err(|error| {
        if error.contains("timed out") {
            format!("Setting up {} timed out. Check your connection and try again.", spec.name)
        } else {
            format!("Could not start setup for {}: {error}", spec.name)
        }
    })?;

    if !output.success {
        return Err(friendly_install_error(spec.name, &output.stderr, &output.stdout));
    }

    if find_program(spec.program).is_none() {
        return Err(format!(
            "{} finished downloading, but Folio Note could not locate `{}`. Click Check again or install manually below.",
            spec.name, spec.program
        ));
    }

    let path_env = child_path_env();
    Ok(status_of(spec, secrets_dir, &path_env))
}
