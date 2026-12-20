use crate::session::SessionInfo;
use crate::tool::{PermissionRequest, PlanStep, ToolCard};
use crate::turn::{SetupIssue, TurnEnd, Usage};
use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum AgentEvent {
    SessionReady { session: SessionInfo },
    SessionUpdated { session: SessionInfo },
    SessionStarted { session_id: String },
    TurnStarted,
    MessageDelta { item_id: String, text: String },
    ThoughtDelta { item_id: String, text: String },
    Tool { tool: ToolCard },
    Plan { steps: Vec<PlanStep> },
    Usage { usage: Usage },
    PermissionRequested { request: PermissionRequest },
    PermissionAutoDenied { tool: ToolCard, reason: String },
    Notice { text: String },
    Compacted,
    Checkpoint { id: String },
    SetupNeeded { issue: SetupIssue },
    TurnEnded { end: TurnEnd },
    Exited { reason: Option<String> },
}

impl AgentEvent {
    pub fn notice(text: impl Into<String>) -> Self {
        Self::Notice { text: text.into() }
    }
}
