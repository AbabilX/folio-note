use crate::http::Api;
use crate::models::default_model;
use crate::models_cache::cached_models;
use crate::openrouter::OpenRouter;
use crate::session::{FALLBACK_MODEL, model_option};
use crate::tool_agent::{ToolAgent, ToolAgentConfig};
use folio_agent_protocol::*;
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Arc;
use std::time::Duration;

const MODELS_WAIT: Duration = Duration::from_secs(10);
const STREAM_WAIT: Duration = Duration::from_secs(180);

#[derive(Clone)]
pub struct OpenRouterConfig {
    pub api_base: String,
    pub api_key: String,
    pub model: String,
    pub system_prompt: String,
    pub work_dir: PathBuf,
    pub mcp_server: McpServer,
    pub resume: Option<String>,
    pub rewind_at: Option<String>,
    pub access: SharedAccess,
}

/// The shared turn loop, talking to OpenRouter.
pub struct OpenRouterAgent(ToolAgent);

impl OpenRouterAgent {
    pub fn start(config: OpenRouterConfig, sink: EventSink) -> Result<Self, String> {
        if config.api_key.trim().is_empty() {
            return Err("Add your OpenRouter API key in Settings → Agents first.".into());
        }
        let models = cached_models(&Api::new(&config.api_base, &config.api_key, MODELS_WAIT), &config.api_base);
        let model = Some(config.model).filter(|model| !model.is_empty()).or_else(|| default_model(&models)).unwrap_or(FALLBACK_MODEL.into());
        let picture_models = models.iter().filter(|model| model.images).map(|model| model.id.clone()).collect();
        let provider = OpenRouter { api: Api::new(&config.api_base, &config.api_key, STREAM_WAIT), picture_models };
        let tool_agent = ToolAgentConfig {
            model_option: model_option(&models, &model),
            contexts: models.iter().filter_map(|model| Some((model.id.clone(), model.context_length?))).collect(),
            thinking: HashMap::new(),
            system_prompt: config.system_prompt,
            work_dir: config.work_dir,
            mcp_server: config.mcp_server,
            resume: config.resume,
            rewind_at: config.rewind_at,
            access: config.access,
        };
        ToolAgent::start(Arc::new(provider), tool_agent, sink).map(Self)
    }
}

impl Agent for OpenRouterAgent {
    fn session(&self) -> SessionInfo {
        self.0.session()
    }

    fn prompt_with(&self, text: &str, attachments: &[Attachment]) -> Result<(), String> {
        self.0.prompt_with(text, attachments)
    }

    fn cancel(&self) -> Result<(), String> {
        self.0.cancel()
    }

    fn set_option(&self, option_id: &str, value: &str) -> Result<SessionInfo, String> {
        self.0.set_option(option_id, value)
    }

    fn answer_permission(&self, request_id: &str, option_id: &str) -> Result<(), String> {
        self.0.answer_permission(request_id, option_id)
    }

    fn authenticate(&self, method_id: &str) -> Result<SessionInfo, String> {
        self.0.authenticate(method_id)
    }

    fn set_access_mode(&self, mode: AccessMode) -> Result<SessionInfo, String> {
        self.0.set_access_mode(mode)
    }

    fn reset_always_allowed(&self) -> Result<SessionInfo, String> {
        self.0.reset_always_allowed()
    }

    fn shutdown(&self) {
        self.0.shutdown()
    }
}
