use crate::history::{new_turn_id, tag_turn};
use crate::http::Api;
use crate::mcp::McpTools;
use crate::models::default_model;
use crate::models_cache::cached_models;
use crate::request::user_message;
use crate::rewind::opening_history;
use crate::session::{FALLBACK_MODEL, session_info};
use crate::state::{Shared, State, Turn};
use crate::turn::run_turn;
use folio_agent_protocol::*;
use std::path::PathBuf;
use std::sync::Arc;
use std::sync::atomic::AtomicBool;
use std::time::{Duration, Instant};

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

pub struct OpenRouterAgent {
    shared: Arc<Shared>,
}

impl OpenRouterAgent {
    pub fn start(config: OpenRouterConfig, sink: EventSink) -> Result<Self, String> {
        if config.api_key.trim().is_empty() {
            return Err("Add your OpenRouter API key in Settings → Agents first.".into());
        }
        let mcp = McpTools::start(&config.mcp_server, &config.work_dir)?;
        let models = cached_models(&Api::new(&config.api_base, &config.api_key, MODELS_WAIT), &config.api_base);
        let model = Some(config.model.clone()).filter(|model| !model.is_empty()).or_else(|| default_model(&models)).unwrap_or(FALLBACK_MODEL.into());
        let (history, resumed) = opening_history(&config.work_dir, config.resume.as_deref(), config.rewind_at.as_deref())?;
        let session = session_info(&history.session_id, &models, &model, config.access.mode());
        let contexts = models.iter().filter_map(|model| Some((model.id.clone(), model.context_length?))).collect();
        let state = State { session: session.clone(), model, contexts, history, ..State::default() };
        let shared = Shared {
            api: Api::new(&config.api_base, &config.api_key, STREAM_WAIT),
            system_prompt: config.system_prompt,
            work_dir: config.work_dir,
            sink,
            access: config.access,
            mcp,
            state: std::sync::Mutex::new(state),
        };
        if !resumed {
            (shared.sink)(AgentEvent::SessionStarted { session_id: history_id(&session) });
        }
        (shared.sink)(AgentEvent::SessionReady { session });
        Ok(Self { shared: Arc::new(shared) })
    }
}

fn history_id(session: &SessionInfo) -> String {
    session.session_id.clone().unwrap_or_default()
}

impl Agent for OpenRouterAgent {
    fn session(&self) -> SessionInfo {
        self.shared.state().session.clone()
    }

    fn prompt_with(&self, text: &str, attachments: &[Attachment]) -> Result<(), String> {
        if text.trim().is_empty() {
            return Err("Write a message first".into());
        }
        check_attachments(attachments)?;
        let mut state = self.shared.state();
        if state.turn.is_some() {
            return Err("OpenRouter is still working. Stop it first.".into());
        }
        state.history.close_open_tool_calls();
        let checkpoint = new_turn_id();
        let mut message = user_message(text, attachments);
        tag_turn(&mut message, &checkpoint);
        state.history.messages.push(message);
        let _ = state.history.save(&self.shared.work_dir);
        let stop = Arc::new(AtomicBool::new(false));
        state.turn = Some(Turn { stop: stop.clone(), started: Instant::now(), steps: 0, usage: Usage::default(), checkpoint });
        (self.shared.sink)(AgentEvent::TurnStarted);
        drop(state);
        let shared = self.shared.clone();
        std::thread::spawn(move || run_turn(shared, stop));
        Ok(())
    }

    fn cancel(&self) -> Result<(), String> {
        self.shared.cancel_turn();
        Ok(())
    }

    fn set_option(&self, option_id: &str, value: &str) -> Result<SessionInfo, String> {
        let mut state = self.shared.state();
        let option = state.session.option(option_id).ok_or("OpenRouter has no such setting")?;
        if !option.values.iter().any(|choice| choice.id == value) {
            return Err("OpenRouter does not offer that model".into());
        }
        state.model = value.to_string();
        state.session = state.session.clone().with_current(option_id, value);
        Ok(state.session.clone())
    }

    fn answer_permission(&self, request_id: &str, option_id: &str) -> Result<(), String> {
        if !matches!(option_id, "allow_once" | "allow_always" | "reject_once") {
            return Err("That choice is not one Folio Note offered".into());
        }
        let sender = self.shared.state().permissions.remove(request_id).ok_or("That permission request is no longer waiting")?;
        sender.send(option_id.to_string()).map_err(|_| "That permission request is no longer waiting".to_string())
    }

    fn authenticate(&self, _method_id: &str) -> Result<SessionInfo, String> {
        Err("Add or change your OpenRouter key in Settings → Agents.".into())
    }

    fn set_access_mode(&self, mode: AccessMode) -> Result<SessionInfo, String> {
        self.shared.access.set_mode(mode);
        let mut state = self.shared.state();
        state.session.access_mode = mode;
        Ok(state.session.clone())
    }

    fn reset_always_allowed(&self) -> Result<SessionInfo, String> {
        let mut state = self.shared.state();
        state.always_allowed.clear();
        state.session.always_allowed.clear();
        Ok(state.session.clone())
    }

    fn shutdown(&self) {
        self.shared.cancel_turn();
        self.shared.mcp.stop();
    }
}

impl Drop for OpenRouterAgent {
    fn drop(&mut self) {
        self.shared.mcp.stop();
    }
}
