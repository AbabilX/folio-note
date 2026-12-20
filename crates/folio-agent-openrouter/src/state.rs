use crate::history::History;
use crate::http::Api;
use crate::mcp::McpTools;
use folio_agent_protocol::{AgentEvent, EventSink, SessionInfo, SharedAccess, TurnEnd, TurnStatus, Usage};
use std::collections::{HashMap, HashSet};
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex, MutexGuard, mpsc};
use std::time::Instant;

const KEEP_CHARS: usize = 2_000_000;

pub struct Turn {
    pub stop: Arc<AtomicBool>,
    pub started: Instant,
    pub steps: u32,
    pub usage: Usage,
    pub checkpoint: String,
}

#[derive(Default)]
pub struct State {
    pub session: SessionInfo,
    pub model: String,
    pub contexts: HashMap<String, u64>,
    pub turn: Option<Turn>,
    pub permissions: HashMap<String, mpsc::Sender<String>>,
    pub always_allowed: HashSet<String>,
    pub history: History,
    pub next_id: u64,
}

impl State {
    pub fn next_id(&mut self, prefix: &str) -> String {
        self.next_id += 1;
        format!("{prefix}-{}", self.next_id)
    }
}

pub struct Shared {
    pub api: Api,
    pub system_prompt: String,
    pub work_dir: PathBuf,
    pub sink: EventSink,
    pub access: SharedAccess,
    pub mcp: McpTools,
    pub state: Mutex<State>,
}

impl Shared {
    pub fn state(&self) -> MutexGuard<'_, State> {
        self.state.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
    }

    pub fn emit_live(&self, stop: &AtomicBool, event: AgentEvent) -> bool {
        let _state = self.state();
        if stop.load(Ordering::SeqCst) {
            return false;
        }
        (self.sink)(event);
        true
    }

    pub fn commit(&self, stop: &AtomicBool, message: serde_json::Value) -> bool {
        let mut state = self.state();
        if stop.load(Ordering::SeqCst) {
            return false;
        }
        state.history.messages.push(message);
        state.history.trim_to(KEEP_CHARS);
        let _ = state.history.save(&self.work_dir);
        true
    }

    pub fn end_turn(&self, stop: &AtomicBool, status: TurnStatus, message: Option<String>) {
        let mut state = self.state();
        if stop.swap(true, Ordering::SeqCst) {
            return;
        }
        state.permissions.clear();
        let Some(turn) = state.turn.take() else { return };
        let _ = state.history.save(&self.work_dir);
        (self.sink)(AgentEvent::Checkpoint { id: turn.checkpoint.clone() });
        let end = TurnEnd { status, message, seconds: turn.started.elapsed().as_secs(), steps: turn.steps };
        (self.sink)(AgentEvent::TurnEnded { end });
    }

    pub fn cancel_turn(&self) {
        let mut state = self.state();
        state.permissions.clear();
        let Some(turn) = state.turn.take() else { return };
        turn.stop.store(true, Ordering::SeqCst);
        (self.sink)(AgentEvent::Checkpoint { id: turn.checkpoint.clone() });
        let end = TurnEnd { status: TurnStatus::Cancelled, message: None, seconds: turn.started.elapsed().as_secs(), steps: turn.steps };
        (self.sink)(AgentEvent::TurnEnded { end });
    }
}
