use crate::history::{history_file, new_turn_id, tag_turn};
use crate::mcp::McpTools;
use crate::provider::Provider;
use crate::request::user_message;
use crate::rewind::opening_history;
use crate::session::session_info;
use crate::state::{Shared, State, Turn};
use crate::thinking::{ThinkingLevels, offer_levels};
use crate::turn::run_turn;
use folio_agent_protocol::*;
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Arc;
use std::sync::atomic::AtomicBool;
use std::time::Instant;

/// What a session needs besides its AI service.
pub struct ToolAgentConfig {
    pub model_option: AgentOption,
    /// How many tokens each model can hold, where that is known.
    pub contexts: HashMap<String, u64>,
    pub thinking: ThinkingLevels,
    pub system_prompt: String,
    pub work_dir: PathBuf,
    pub mcp_server: McpServer,
    pub resume: Option<String>,
    pub rewind_at: Option<String>,
    pub access: SharedAccess,
}

/// Folio Note's own agent: a model of some AI service with Folio Note's tools.
pub struct ToolAgent {
    shared: Arc<Shared>,
}

impl ToolAgent {
    pub fn start(provider: Arc<dyn Provider>, config: ToolAgentConfig, sink: EventSink) -> Result<Self, String> {
        let mcp = McpTools::start(&config.mcp_server, &config.work_dir)?;
        let history_file = history_file(&config.work_dir, provider.agent_id());
        let (history, resumed) = opening_history(provider.as_ref(), &history_file, config.resume.as_deref(), config.rewind_at.as_deref())?;
        let model = config.model_option.current.clone();
        let mut session = session_info(provider.agent_id(), &history.session_id, config.model_option, config.access.mode());
        offer_levels(&mut session, &config.thinking, &model);
        let state = State { session: session.clone(), model, contexts: config.contexts, thinking: config.thinking, history, ..State::default() };
        let shared = Shared {
            provider,
            system_prompt: config.system_prompt,
            history_file,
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

impl Agent for ToolAgent {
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
            return Err(format!("{} is still working. Stop it first.", self.shared.provider.name()));
        }
        state.history.close_open_tool_calls();
        let checkpoint = new_turn_id();
        let mut message = user_message(text, attachments);
        tag_turn(&mut message, &checkpoint);
        state.history.messages.push(message);
        let _ = state.history.save_to(&self.shared.history_file);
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
        let option = state.session.option(option_id).ok_or_else(|| format!("{} has no such setting", self.shared.provider.name()))?;
        if !option.values.iter().any(|choice| choice.id == value) {
            return Err(format!("{} does not offer that choice", self.shared.provider.name()));
        }
        let mut session = state.session.clone().with_current(option_id, value);
        if option_id == "model" {
            state.model = value.to_string();
            offer_levels(&mut session, &state.thinking, value);
        }
        state.session = session.clone();
        Ok(session)
    }

    fn answer_permission(&self, request_id: &str, option_id: &str) -> Result<(), String> {
        if !matches!(option_id, "allow_once" | "allow_always" | "reject_once") {
            return Err("That choice is not one Folio Note offered".into());
        }
        let sender = self.shared.state().permissions.remove(request_id).ok_or("That permission request is no longer waiting")?;
        sender.send(option_id.to_string()).map_err(|_| "That permission request is no longer waiting".to_string())
    }

    fn authenticate(&self, _method_id: &str) -> Result<SessionInfo, String> {
        Err(self.shared.provider.setup_hint().into())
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

impl Drop for ToolAgent {
    fn drop(&mut self) {
        self.shared.mcp.stop();
    }
}
