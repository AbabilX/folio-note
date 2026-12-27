use crate::catalog::{AgentSpec, Transport, find_spec};
use crate::chatgpt::start_chatgpt_session;
use crate::claude::ClaudeAgent;
use crate::detect::{child_path_env, find_program};
use crate::mcp::folio_mcp_server;
use crate::openrouter::start_openrouter;
use crate::secrets::secret_env;
use crate::system_prompt::FOLIO_SYSTEM_PROMPT;
use folio_agent_acp::{AcpClient, AcpConfig, LaunchSpec};
use folio_agent_protocol::{Agent, EventSink, SharedAccess};
use std::path::PathBuf;

#[derive(Clone, Debug)]
pub struct SessionRequest {
    pub agent_id: String,
    pub data_dir: PathBuf,
    pub work_dir: PathBuf,
    pub mcp_path: PathBuf,
    pub secrets_dir: PathBuf,
    pub resume: Option<String>,
    pub rewind_at: Option<String>,
    pub access: SharedAccess,
}

pub fn start_session(request: &SessionRequest, sink: EventSink) -> Result<Box<dyn Agent>, String> {
    let spec = find_spec(&request.agent_id).ok_or_else(|| format!("Folio Note does not know the agent {}", request.agent_id))?;
    match spec.transport {
        Transport::OpenRouter => return Ok(Box::new(start_openrouter(request, sink)?)),
        Transport::ChatGpt => return Ok(Box::new(start_chatgpt_session(request, sink)?)),
        Transport::ClaudeSdk | Transport::Acp => {}
    }
    if spec.transport == Transport::Acp && request.rewind_at.is_some() {
        return Err(format!("{} cannot rewind a conversation", spec.name));
    }
    let program = find_program(spec.program).ok_or_else(|| format!("{} is not installed. {}", spec.name, spec.setup))?;
    let mut env = vec![("PATH".to_string(), child_path_env())];
    env.extend(secret_env(&request.secrets_dir, spec.env_secrets));
    if spec.transport == Transport::ClaudeSdk {
        return Ok(Box::new(ClaudeAgent::start(request, &program, env, sink)?));
    }
    Ok(Box::new(AcpClient::start(acp_config(spec, request, program, env), sink)?))
}

pub fn acp_config(spec: &AgentSpec, request: &SessionRequest, program: PathBuf, env: Vec<(String, String)>) -> AcpConfig {
    AcpConfig {
        agent_id: spec.id.into(),
        name: spec.name.into(),
        launch: LaunchSpec {
            program,
            args: spec.acp_args.iter().map(|arg| arg.to_string()).collect(),
            cwd: request.work_dir.clone(),
            env,
        },
        auth_method: None,
        setup_hint: spec.setup.into(),
        mcp_servers: vec![folio_mcp_server(&request.mcp_path, &request.data_dir)],
        system_prompt: FOLIO_SYSTEM_PROMPT.into(),
        resume: request.resume.clone(),
        access: request.access.clone(),
    }
}
