use crate::config::AcpConfig;
use crate::rpc::RpcProcess;
use crate::state::State;
use crate::{auth, dispatch, handshake};
use cairn_agent_protocol::{Agent, AgentEvent, EventSink, SessionInfo};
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
        if let Some(method) = &config.auth_method {
            let wait = Some(Duration::from_secs(60));
            rpc.call("authenticate", json!({ "methodId": method }), wait).map_err(|error| error.message).inspect_err(|_| rpc.stop())?;
        }
        let state = Mutex::new(State::new(&config.agent_id, methods));
        let shared = Arc::new(Shared { rpc, config, sink, init, state });
        shared.open().inspect_err(|_| shared.rpc.stop())?;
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

    fn prompt(&self, text: &str) -> Result<(), String> {
        self.shared.prompt(text)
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

    fn set_notes_writes(&self, allow: bool) -> Result<(), String> {
        self.shared.config.notes_access.set_allow_writes(allow);
        Ok(())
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
