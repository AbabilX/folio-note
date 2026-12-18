use crate::catalog::{AgentSpec, CATALOG, InstallHint, Transport};
use crate::claude::helper_path;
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
    pub problem: Option<String>,
    pub install: Vec<InstallHint>,
    pub login_command: String,
    pub setup: String,
    pub docs_url: String,
    pub secrets: Vec<SecretStatus>,
}

pub fn list_agents(secrets_dir: &Path) -> Vec<AgentStatus> {
    let path_env = child_path_env();
    CATALOG.iter().map(|spec| status_of(spec, secrets_dir, &path_env)).collect()
}

pub fn status_of(spec: &AgentSpec, secrets_dir: &Path, path_env: &str) -> AgentStatus {
    let program = find_program(spec.program);
    let version = program.as_deref().and_then(|path| program_version(path, spec.version_args, path_env));
    let problem = match (&program, spec.transport) {
        (None, _) => Some(format!("{} is not installed.", spec.name)),
        (Some(_), Transport::ClaudeSdk) => helper_path::helper_launch().err(),
        (Some(_), Transport::Acp) => None,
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
        problem,
        install: spec.install.to_vec(),
        login_command: spec.login_command.into(),
        setup: spec.setup.into(),
        docs_url: spec.docs_url.into(),
        secrets: spec.env_secrets.iter().map(|name| SecretStatus { name: name.to_string(), set: is_secret_set(secrets_dir, name) }).collect(),
    }
}
