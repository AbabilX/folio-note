use crate::config::AcpConfig;
use crate::rpc::RpcProcess;
use crate::state::State;
use crate::{auth, dispatch, handshake, prompt};
use cairn_agent_protocol::{AccessMode, Agent, AgentEvent, Attachment, EventSink, SessionInfo, SetupIssue, SetupKind};
use serde_json::{Value, json};
use std::sync::{Arc, Mutex, MutexGuard};
use std::time::Duration;

pub struct Shared {
    pub rpc: Arc<RpcProcess>,
    pub config: AcpConfig,
    pub sink: EventSink,
    pub init: Value,
    pub state: Mutex<State>,
}

impl Shared {
    pub fn state(&self) -> MutexGuard<'_, State> {
        self.state.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
    }

    pub fn emit(&self, events: Vec<AgentEvent>) {
        for event in events {
            (self.sink)(event);
        }
    }
}

pub struct AcpClient {
    shared: Arc<Shared>,
}

impl AcpClient {
    pub fn start(config: AcpConfig, sink: EventSink) -> Result<Self, String> {
        let (rpc, incoming) = RpcProcess::spawn(&config.launch)?;
        let init = handshake::initialize(&rpc).inspect_err(|_| rpc.stop())?;
        let methods = auth::parse_methods(&init["authMethods"]);
        let mut initial_auth_error: Option<String> = None;
        if let Some(method) = &config.auth_method
            && methods.iter().any(|entry| entry.id == *method)
        {
            let wait = Some(Duration::from_secs(60));
            if let Err(error) = rpc.call("authenticate", json!({ "methodId": method }), wait) {
                initial_auth_error = Some(auth::friendly_error(&error.message));
            }
        }
        let mut first_state = State::new(&config.agent_id, methods);
        first_state.session.prompt_support = prompt::support_from(&init);
        let state = Mutex::new(first_state);
        let shared = Arc::new(Shared { rpc, config, sink, init, state });
        if let Some(reason) = initial_auth_error {
            shared.state().session.needs_sign_in = true;
            shared.emit(vec![AgentEvent::SetupNeeded { issue: SetupIssue::new(SetupKind::SignIn, reason) }]);
        } else {
            shared.open().inspect_err(|_| shared.rpc.stop())?;
        }
        shared.apply_start_mode();
        let reader = shared.clone();
        std::thread::spawn(move || dispatch::run(reader, incoming));
        let session = shared.state().session.clone();
        shared.emit(vec![AgentEvent::SessionReady { session }]);
        Ok(Self { shared })
    }
}

impl Agent for AcpClient {
    fn session(&self) -> SessionInfo {
        self.shared.state().session.clone()
    }

    fn prompt_with(&self, text: &str, attachments: &[Attachment]) -> Result<(), String> {
        self.shared.prompt(text, attachments)
    }

    fn cancel(&self) -> Result<(), String> {
        self.shared.cancel()
    }

    fn set_option(&self, option_id: &str, value: &str) -> Result<SessionInfo, String> {
        self.shared.set_option(option_id, value)
    }

    fn answer_permission(&self, request_id: &str, option_id: &str) -> Result<(), String> {
        self.shared.answer_permission(request_id, option_id)
    }

    fn authenticate(&self, method_id: &str) -> Result<SessionInfo, String> {
        self.shared.authenticate(method_id)
    }

    fn set_access_mode(&self, mode: AccessMode) -> Result<SessionInfo, String> {
        self.shared.set_access_mode(mode)
    }

    fn shutdown(&self) {
        self.shared.rpc.stop();
    }
}

impl Drop for AcpClient {
    fn drop(&mut self) {
        self.shared.rpc.stop();
    }
}
