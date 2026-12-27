use crate::auth_cli::check_signed_in;
use crate::catalog::{AgentSpec, CATALOG, InstallHint, Transport};
use crate::chatgpt::chatgpt_status;
use crate::claude::helper_path;
use crate::openrouter::openrouter_status;
use crate::detect::{child_path_env, find_program};
use crate::secrets::is_secret_set;
use crate::version::program_version;
use serde::Serialize;
use std::path::Path;

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct SecretStatus {
    pub name: String,
    pub set: bool,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct AgentStatus {
    pub id: String,
    pub name: String,
    pub description: String,
    pub transport: Transport,
    pub found: bool,
    pub path: String,
    pub version: Option<String>,
    pub ready: bool,
    pub signed_in: Option<bool>,
    pub problem: Option<String>,
    pub install: Vec<InstallHint>,
    pub login_command: String,
    pub setup: String,
    pub docs_url: String,
    pub secrets: Vec<SecretStatus>,
}

pub fn list_agents(secrets_dir: &Path) -> Vec<AgentStatus> {
    let path_env = child_path_env();
    std::thread::scope(|scope| {
        let handles: Vec<_> = CATALOG
            .iter()
            .map(|spec| scope.spawn(|| status_of(spec, secrets_dir, &path_env)))
            .collect();
        handles
            .into_iter()
            .zip(CATALOG.iter())
            .map(|(handle, spec)| handle.join().unwrap_or_else(|_| status_of(spec, secrets_dir, &path_env)))
            .collect()
    })
}

pub fn status_of(spec: &AgentSpec, secrets_dir: &Path, path_env: &str) -> AgentStatus {
    match spec.transport {
        Transport::OpenRouter => return openrouter_status(spec, secrets_dir),
        Transport::ChatGpt => return chatgpt_status(spec, secrets_dir),
        Transport::ClaudeSdk | Transport::Acp => {}
    }
    let program = find_program(spec.program);
    let version = program.as_deref().and_then(|path| program_version(path, spec.version_args, path_env));
    let problem = match (&program, spec.transport) {
        (None, _) => Some(format!("{} is not installed.", spec.name)),
        (Some(_), Transport::ClaudeSdk) => helper_path::helper_launch().err(),
        (Some(_), _) => None,
    };
    let signed_in = match (&program, &problem) {
        (Some(path), None) => check_signed_in(spec, path, path_env),
        _ => None,
    };
    AgentStatus {
        id: spec.id.into(),
        name: spec.name.into(),
        description: spec.description.into(),
        transport: spec.transport,
        found: program.is_some(),
        path: program.map(|path| path.to_string_lossy().into_owned()).unwrap_or_default(),
        version,
        ready: problem.is_none(),
        signed_in,
        problem,
        install: spec.install.to_vec(),
        login_command: spec.login_command.into(),
        setup: spec.setup.into(),
        docs_url: spec.docs_url.into(),
        secrets: spec.env_secrets.iter().map(|name| SecretStatus { name: name.to_string(), set: is_secret_set(secrets_dir, name) }).collect(),
    }
}
