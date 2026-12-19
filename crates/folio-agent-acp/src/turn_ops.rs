use crate::client::Shared;
use crate::rpc::RpcError;
use crate::state::Turn;
use crate::{auth, prompt, updates};
use folio_agent_protocol::{AgentEvent, Attachment, SetupIssue, SetupKind, TurnEnd, TurnStatus, check_attachments};
use serde_json::{Value, json};
use std::sync::Arc;
use std::time::Duration;

const CANCEL_GRACE: Duration = Duration::from_secs(10);

impl Shared {
    pub fn prompt(self: &Arc<Self>, text: &str, attachments: &[Attachment]) -> Result<(), String> {
        if text.trim().is_empty() {
            return Err("Write a message first".into());
        }
        check_attachments(attachments)?;
        if let Some(reason) = self.state().session.prompt_support.refusal(attachments) {
            return Err(reason);
        }
        if self.state().session_id().is_none() {
            self.open()?;
        }
        let (session_id, key, content) = {
            let mut state = self.state();
            let session_id = state.session_id().ok_or("Sign in to the agent first")?;
            if state.turn.is_some() {
                return Err("The agent is still working. Stop it first.".into());
            }
            state.turns_started += 1;
            let turn = Turn::new(state.turns_started);
            let key = turn.key.clone();
            state.turn = Some(turn);
            let is_command = text.trim_start().starts_with('/');
            let system = (!state.prompted && !is_command).then_some(self.config.system_prompt.as_str());
            state.prompted = state.prompted || !is_command;
            (session_id, key, prompt::content(text, system, attachments))
        };
        self.emit(vec![AgentEvent::TurnStarted]);
        let params = json!({ "sessionId": session_id, "prompt": content });
        let pending = match self.rpc.send_request("session/prompt", params) {
            Ok(pending) => pending,
            Err(error) => {
                self.finish_turn(&key, Err(error.clone()));
                return Err(error.message);
            }
        };
        let shared = self.clone();
        std::thread::spawn(move || {
            let answer = shared.rpc.wait(pending, None);
            shared.rpc.drain_incoming();
            shared.finish_turn(&key, answer);
        });
        Ok(())
    }

    pub fn cancel(self: &Arc<Self>) -> Result<(), String> {
        let (session_id, key, waiting) = {
            let mut state = self.state();
            let Some(turn) = state.turn.as_mut() else { return Ok(()) };
            turn.cancelled = true;
            let key = turn.key.clone();
            let waiting: Vec<(Value, Value)> = state.permissions.drain().map(|(_, pending)| {
                let reply = pending.cancel_reply();
                (pending.rpc_id, reply)
            }).collect();
            (state.session_id(), key, waiting)
        };
        for (rpc_id, reply) in waiting {
            let _ = self.rpc.respond(&rpc_id, reply);
        }
        self.rpc.notify("session/cancel", json!({ "sessionId": session_id }))?;
        let shared = self.clone();
        std::thread::spawn(move || {
            std::thread::sleep(CANCEL_GRACE);
            let stuck = shared.state().turn.as_ref().is_some_and(|turn| turn.key == key);
            if stuck {
                shared.finish_turn(&key, Err(RpcError::plain("The agent did not stop in time, so Folio Note stopped it.")));
                shared.rpc.stop();
            }
        });
        Ok(())
    }

    pub fn finish_turn(&self, key: &str, answer: Result<Value, RpcError>) {
        let (turn, waiting) = {
            let mut state = self.state();
            if state.turn.as_ref().is_none_or(|turn| turn.key != key) {
                return;
            }
            let waiting: Vec<(Value, Value)> = state.permissions.drain().map(|(_, pending)| {
                let reply = pending.cancel_reply();
                (pending.rpc_id, reply)
            }).collect();
            state.tools.clear();
            state.suppressed_tools.clear();
            (state.turn.take().unwrap_or_else(|| Turn::new(0)), waiting)
        };
        for (rpc_id, reply) in waiting {
            let _ = self.rpc.respond(&rpc_id, reply);
        }
        let mut events = Vec::new();
        let (status, message) = match answer {
            Ok(result) => {
                events.extend(updates::usage_from_prompt(&result));
                let status = prompt::status_of(result["stopReason"].as_str().unwrap_or("end_turn"));
                (if turn.cancelled { TurnStatus::Cancelled } else { status }, None)
            }
            Err(_) if turn.cancelled => (TurnStatus::Cancelled, None),
            Err(error) => {
                if auth::is_auth_error(error.code, &error.message) {
                    let issue = SetupIssue::new(SetupKind::SignIn, format!("{}: {}", self.config.name, error.message));
                    events.push(AgentEvent::SetupNeeded { issue });
                }
                (TurnStatus::Failed, Some(error.message))
            }
        };
        let end = TurnEnd { status, message, seconds: turn.started.elapsed().as_secs(), steps: turn.steps };
        events.push(AgentEvent::TurnEnded { end });
        self.emit(events);
    }
}
