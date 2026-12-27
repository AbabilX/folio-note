use crate::catalog::AgentSpec;
use crate::launch::SessionRequest;
use crate::mcp::folio_mcp_server;
use crate::status::AgentStatus;
use crate::system_prompt::FOLIO_SYSTEM_PROMPT;
use folio_agent_openrouter::{KeyFile, OPENROUTER_API, OpenRouterAgent, OpenRouterConfig};
use folio_agent_protocol::EventSink;
use std::path::{Path, PathBuf};

pub fn openrouter_key_file(data_dir: &Path) -> KeyFile {
    KeyFile::in_data_dir(data_dir)
}

pub fn data_dir_of(secrets_dir: &Path) -> PathBuf {
    secrets_dir.parent().map(Path::to_path_buf).unwrap_or_else(|| secrets_dir.to_path_buf())
}

pub fn openrouter_status(spec: &AgentSpec, secrets_dir: &Path) -> AgentStatus {
    let key_set = openrouter_key_file(&data_dir_of(secrets_dir)).status().set;
    built_in_status(spec, (!key_set).then(|| "Add your OpenRouter API key to use it.".to_string()))
}

/// The status of an agent that needs no program: it is ready without a problem.
pub fn built_in_status(spec: &AgentSpec, problem: Option<String>) -> AgentStatus {
    AgentStatus {
        id: spec.id.into(),
        name: spec.name.into(),
        description: spec.description.into(),
        transport: spec.transport,
        found: true,
        path: String::new(),
        version: None,
        ready: problem.is_none(),
        signed_in: Some(problem.is_none()),
        problem,
        install: Vec::new(),
        login_command: String::new(),
        setup: spec.setup.into(),
        docs_url: spec.docs_url.into(),
        secrets: Vec::new(),
    }
}

pub fn start_openrouter(request: &SessionRequest, sink: EventSink) -> Result<OpenRouterAgent, String> {
    let saved = openrouter_key_file(&request.data_dir).load();
    let config = OpenRouterConfig {
        api_base: OPENROUTER_API.into(),
        api_key: saved.api_key,
        model: saved.model,
        system_prompt: FOLIO_SYSTEM_PROMPT.into(),
        work_dir: request.work_dir.clone(),
        mcp_server: folio_mcp_server(&request.mcp_path, &request.data_dir),
        resume: request.resume.clone(),
        rewind_at: request.rewind_at.clone(),
        access: request.access.clone(),
    };
    OpenRouterAgent::start(config, sink)
}
