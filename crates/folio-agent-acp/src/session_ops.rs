use crate::client::Shared;
use crate::{access, auth, handshake, options, permission, prompt};
use folio_agent_protocol::{AccessMode, AgentEvent, SessionInfo, SetupIssue, SetupKind};
use serde_json::json;
use std::time::Duration;

const SETTING_WAIT: Duration = Duration::from_secs(30);
const SIGN_IN_WAIT: Duration = Duration::from_secs(300);

impl Shared {
    pub fn open(&self) -> Result<(), String> {
        let mcp = prompt::mcp_entries(&self.config.mcp_servers);
        let resume = self.config.resume.as_deref();
        match handshake::open_session(&self.rpc, &self.init, &self.config.launch.cwd, &mcp, resume) {
            Ok(opened) => {
                let mut state = self.state();
                state.session.session_id = Some(opened.session_id);
                state.session.needs_sign_in = false;
                state.prompted = opened.resumed;
                state.apply_options(options::parse(&opened.result));
                Ok(())
            }
            Err(error) if auth::is_auth_error(error.code, &error.message) => {
                let message = {
                    let mut state = self.state();
                    state.session.needs_sign_in = true;
                    auth::sign_in_message(&self.config.name, &state.session.auth_methods, &error.message, &self.config.setup_hint)
                };
                self.emit(vec![AgentEvent::SetupNeeded { issue: SetupIssue::new(SetupKind::SignIn, message) }]);
                Ok(())
            }
            Err(error) => Err(format!("{}: {}", self.config.name, error.message)),
        }
    }

    pub fn set_option(&self, option_id: &str, value: &str) -> Result<SessionInfo, String> {
        let (session_id, legacy) = {
            let state = self.state();
            let option = state.session.option(option_id).ok_or("The agent has no such setting")?;
            if !option.values.iter().any(|choice| choice.id == value) {
                return Err("The agent does not offer that choice".into());
            }
            (state.session_id().ok_or("The agent has no session yet")?, state.legacy_options)
        };
        let (method, params) = options::set_request(legacy, &session_id, option_id, value);
        let result = self.rpc.call(method, params, Some(SETTING_WAIT)).map_err(|error| error.message)?;
        {
            let mut state = self.state();
            if result["configOptions"].is_array() {
                state.apply_options(options::parse(&result));
            } else {
                state.session = std::mem::take(&mut state.session).with_current(option_id, value);
            }
        }
        Ok(self.follow_agent_mode())
    }

    pub fn set_access_mode(&self, mode: AccessMode) -> Result<SessionInfo, String> {
        let target = {
            let state = self.state();
            if !access::supported_modes(&state.session).contains(&mode) {
                return Err(format!("Not supported by {}", self.config.name));
            }
            access::agent_value_for(&state.session, mode).filter(|(id, value)| state.session.option(id).is_some_and(|option| option.current != *value))
        };
        if let Some((option_id, value)) = target {
            self.set_option(&option_id, &value)?;
        }
        self.config.access.set_mode(mode);
        Ok(self.publish_access())
    }

    pub fn apply_start_mode(&self) {
        let has_session = self.state().session_id().is_some();
        if has_session && self.set_access_mode(self.config.access.mode()).is_err() {
            self.config.access.set_mode(AccessMode::Manual);
            let _ = self.set_access_mode(AccessMode::Manual);
        }
        let mut state = self.state();
        access::refresh(&mut state.session, self.config.access.mode());
    }

    pub fn follow_agent_mode(&self) -> SessionInfo {
        let agent_mode = {
            let state = self.state();
            let folio_mode_on_agent = access::agent_value_for(&state.session, self.config.access.mode()).is_some();
            access::agent_current_mode(&state.session).filter(|_| folio_mode_on_agent)
        };
        if let Some(mode) = agent_mode {
            self.config.access.set_mode(mode);
        }
        self.publish_access()
    }

    fn publish_access(&self) -> SessionInfo {
        let session = {
            let mut state = self.state();
            access::refresh(&mut state.session, self.config.access.mode());
            state.session.clone()
        };
        self.emit(vec![AgentEvent::SessionUpdated { session: session.clone() }]);
        session
    }

    pub fn authenticate(&self, method_id: &str) -> Result<SessionInfo, String> {
        let known = self.state().session.auth_methods.iter().any(|method| method.id == method_id);
        if !known {
            return Err("The agent does not offer that sign-in".into());
        }
        let params = json!({ "methodId": method_id });
        self.rpc.call("authenticate", params, Some(SIGN_IN_WAIT)).map_err(|error| auth::friendly_error(&error.message))?;
        if self.state().session_id().is_none() {
            self.open()?;
            self.apply_start_mode();
        }
        let session = self.state().session.clone();
        self.emit(vec![AgentEvent::SessionUpdated { session: session.clone() }]);
        Ok(session)
    }

    pub fn answer_permission(&self, request_id: &str, option_id: &str) -> Result<(), String> {
        let mut state = self.state();
        let pending = state.permissions.get(request_id).ok_or("That permission request is no longer waiting")?;
        let reply = permission::answer(pending, option_id)?;
        let pending = state.permissions.remove(request_id).ok_or("gone")?;
        drop(state);
        self.rpc.respond(&pending.rpc_id, reply)
    }
}
