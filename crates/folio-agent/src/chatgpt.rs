use crate::catalog::AgentSpec;
use crate::launch::SessionRequest;
use crate::mcp::folio_mcp_server;
use crate::openrouter::{built_in_status, data_dir_of};
use crate::status::AgentStatus;
use crate::system_prompt::FOLIO_SYSTEM_PROMPT;
use folio_agent_chatgpt::{Addresses, ChatGpt, ChatGptConfig, SignInState, WEB_SEARCH_PROMPT, start_chatgpt};
use folio_agent_openrouter::ToolAgent;
use folio_agent_protocol::EventSink;
use std::path::Path;

pub fn chatgpt_account(data_dir: &Path) -> ChatGpt {
    ChatGpt::new(Addresses::openai(), data_dir)
}

pub fn chatgpt_status(spec: &AgentSpec, secrets_dir: &Path) -> AgentStatus {
    let problem = match chatgpt_account(&data_dir_of(secrets_dir)).status().state {
        SignInState::SignedIn => None,
        SignInState::SignedOut => Some("Continue with ChatGPT to use it."),
        SignInState::Ended => Some("Your ChatGPT sign-in has ended. Sign in again."),
    };
    built_in_status(spec, problem.map(str::to_string))
}

pub fn start_chatgpt_session(request: &SessionRequest, sink: EventSink) -> Result<ToolAgent, String> {
    let config = ChatGptConfig {
        addresses: Addresses::openai(),
        data_dir: request.data_dir.clone(),
        system_prompt: format!("{FOLIO_SYSTEM_PROMPT}\n{WEB_SEARCH_PROMPT}"),
        work_dir: request.work_dir.clone(),
        mcp_server: folio_mcp_server(&request.mcp_path, &request.data_dir),
        resume: request.resume.clone(),
        rewind_at: request.rewind_at.clone(),
        access: request.access.clone(),
    };
    start_chatgpt(config, sink)
}
