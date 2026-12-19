use crate::elicitation::ElicitationField;
use crate::options::ParsedOptions;
use folio_agent_protocol::{AuthMethod, SessionInfo, ToolCard};
use serde_json::Value;
use std::collections::{HashMap, HashSet};
use std::time::Instant;

pub enum PendingKind {
    Permission { options: Vec<Value> },
    Elicitation { fields: Vec<ElicitationField> },
}

pub struct PendingPermission {
    pub rpc_id: Value,
    pub kind: PendingKind,
}

impl PendingPermission {
    pub fn cancel_reply(&self) -> Value {
        match &self.kind {
            PendingKind::Permission { .. } => crate::permission::cancelled(),
            PendingKind::Elicitation { .. } => crate::elicitation::cancelled(),
        }
    }
}

pub struct Turn {
    pub key: String,
    pub started: Instant,
    pub steps: u32,
    pub message_item: Option<String>,
    pub thought_item: Option<String>,
    pub items: u32,
    pub cancelled: bool,
}

impl Turn {
    pub fn new(number: u64) -> Self {
        Self {
            key: format!("turn{number}"),
            started: Instant::now(),
            steps: 0,
            message_item: None,
            thought_item: None,
            items: 0,
            cancelled: false,
        }
    }

    pub fn text_item(&mut self, thought: bool) -> (String, bool) {
        let slot = if thought { &self.thought_item } else { &self.message_item };
        if let Some(id) = slot {
            return (id.clone(), false);
        }
        self.items += 1;
        let id = format!("{}-{}{}", self.key, if thought { "t" } else { "m" }, self.items);
        if thought {
            self.thought_item = Some(id.clone());
        } else {
            self.message_item = Some(id.clone());
        }
        (id, true)
    }

    pub fn close_text(&mut self) {
        self.message_item = None;
        self.thought_item = None;
    }
}

#[derive(Default)]
pub struct State {
    pub session: SessionInfo,
    pub legacy_options: bool,
    pub tools: HashMap<String, ToolCard>,
    pub suppressed_tools: HashSet<String>,
    pub permissions: HashMap<String, PendingPermission>,
    pub turn: Option<Turn>,
    pub turns_started: u64,
    pub prompted: bool,
    pub permission_count: u64,
}

impl State {
    pub fn new(agent: &str, auth_methods: Vec<AuthMethod>) -> Self {
        let session = SessionInfo { agent: agent.to_string(), auth_methods, ..SessionInfo::default() };
        Self { session, ..Self::default() }
    }

    pub fn apply_options(&mut self, parsed: ParsedOptions) {
        self.session.options = parsed.options;
        self.legacy_options = parsed.legacy;
    }

    pub fn session_id(&self) -> Option<String> {
        self.session.session_id.clone()
    }

    pub fn next_permission_id(&mut self) -> String {
        self.permission_count += 1;
        format!("perm{}", self.permission_count)
    }
}
