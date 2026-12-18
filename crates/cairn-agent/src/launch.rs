use crate::catalog::{AgentSpec, Transport, find_spec};
use crate::claude::ClaudeAgent;
use crate::detect::{child_path_env, find_program};
use crate::mcp::cairn_mcp_server;
use crate::secrets::secret_env;
use crate::system_prompt::CAIRN_SYSTEM_PROMPT;
use cairn_agent_acp::{AcpClient, AcpConfig, LaunchSpec};
use cairn_agent_protocol::{Agent, EventSink, NotesAccess};
use std::path::PathBuf;

#[derive(Clone, Debug)]
pub struct SessionRequest {
    pub agent_id: String,
    pub data_dir: PathBuf,
    pub work_dir: PathBuf,
    pub mcp_path: PathBuf,
    pub secrets_dir: PathBuf,
    pub resume: Option<String>,
    pub notes_access: NotesAccess,
}

pub fn start_session(request: &SessionRequest, sink: EventSink) -> Result<Box<dyn Agent>, String> {
    let spec = find_spec(&request.agent_id).ok_or_else(|| format!("Cairn does not know the agent {}", request.agent_id))?;
    let program = find_program(spec.program).ok_or_else(|| format!("{} is not installed. {}", spec.name, spec.setup))?;
    let mut env = vec![("PATH".to_string(), child_path_env())];
    env.extend(secret_env(&request.secrets_dir, spec.env_secrets));
    match spec.transport {
        Transport::ClaudeSdk => Ok(Box::new(ClaudeAgent::start(request, &program, env, sink)?)),
        Transport::Acp => Ok(Box::new(AcpClient::start(acp_config(spec, request, program, env), sink)?)),
    }
}

fn default_auth_method(spec: &AgentSpec, env: &[(String, String)]) -> Option<String> {
    if spec.id != "gemini" {
        return None;
    }
    let has_key = env.iter().any(|(key, value)| key == "GEMINI_API_KEY" && !value.is_empty())
        || std::env::var_os("GEMINI_API_KEY").is_some_and(|value| !value.is_empty());
    has_key.then(|| "gemini-api-key".to_string())
}

pub fn acp_config(spec: &AgentSpec, request: &SessionRequest, program: PathBuf, env: Vec<(String, String)>) -> AcpConfig {
    let auth_method = default_auth_method(spec, &env);
    AcpConfig {
        agent_id: spec.id.into(),
        name: spec.name.into(),
        launch: LaunchSpec {
            program,
            args: spec.acp_args.iter().map(|arg| arg.to_string()).collect(),
            cwd: request.work_dir.clone(),
            env,
        },
        auth_method,
        setup_hint: spec.setup.into(),
        mcp_servers: vec![cairn_mcp_server(&request.mcp_path, &request.data_dir)],
        system_prompt: CAIRN_SYSTEM_PROMPT.into(),
        resume: request.resume.clone(),
        notes_access: request.notes_access.clone(),
    }
}
