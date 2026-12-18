use crate::notes_access::{FOLIO_READ_TOOLS, FOLIO_WRITE_TOOLS, is_auto_safe_folio_call};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::sync::Arc;
use std::sync::atomic::{AtomicU8, Ordering};

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum AccessMode {
    Auto,
    #[default]
    Manual,
    AcceptEdits,
    Plan,
    Bypass,
}

pub const ACCESS_MODES: [AccessMode; 5] = [AccessMode::Auto, AccessMode::Manual, AccessMode::AcceptEdits, AccessMode::Plan, AccessMode::Bypass];

pub const PLAN_REASON: &str = "Plan mode is on in Folio Note, so nothing can be changed. Present your plan; the user switches the mode when they want you to edit.";
pub const AUTO_BLOCKED_REASON: &str =
    "Auto mode in Folio Note blocks commands, web access and file changes outside the notes. The user can switch to Manual to be asked instead.";

impl AccessMode {
    fn number(self) -> u8 {
        ACCESS_MODES.iter().position(|mode| *mode == self).unwrap_or(1) as u8
    }

    fn from_number(number: u8) -> Self {
        ACCESS_MODES.get(number as usize).copied().unwrap_or_default()
    }
}

#[derive(Clone, Debug)]
pub struct SharedAccess(Arc<AtomicU8>);

impl SharedAccess {
    pub fn new(mode: AccessMode) -> Self {
        Self(Arc::new(AtomicU8::new(mode.number())))
    }

    pub fn mode(&self) -> AccessMode {
        AccessMode::from_number(self.0.load(Ordering::SeqCst))
    }

    pub fn set_mode(&self, mode: AccessMode) {
        self.0.store(mode.number(), Ordering::SeqCst);
    }
}

impl Default for SharedAccess {
    fn default() -> Self {
        Self::new(AccessMode::default())
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ToolDecision {
    Allow,
    Ask,
    Deny(&'static str),
}

pub fn decide_tool(mode: AccessMode, kind: &str, folio_tool: Option<&str>, input: Option<&Value>) -> ToolDecision {
    if mode == AccessMode::Bypass {
        return ToolDecision::Allow;
    }
    match folio_tool {
        Some(tool) if FOLIO_READ_TOOLS.contains(&tool) => ToolDecision::Allow,
        Some(tool) if FOLIO_WRITE_TOOLS.contains(&tool) => decide_note_write(mode, tool, input),
        _ => decide_other_tool(mode, kind),
    }
}

fn decide_note_write(mode: AccessMode, tool: &str, input: Option<&Value>) -> ToolDecision {
    match mode {
        AccessMode::Plan => ToolDecision::Deny(PLAN_REASON),
        AccessMode::Manual => ToolDecision::Ask,
        _ if is_auto_safe_folio_call(Some(tool), input) => ToolDecision::Allow,
        _ => ToolDecision::Ask,
    }
}

fn decide_other_tool(mode: AccessMode, kind: &str) -> ToolDecision {
    let looks_only = matches!(kind, "read" | "search" | "think");
    let changes_files = matches!(kind, "edit" | "delete" | "move");
    match mode {
        AccessMode::Bypass => ToolDecision::Allow,
        AccessMode::Manual => ToolDecision::Ask,
        _ if looks_only => ToolDecision::Allow,
        AccessMode::AcceptEdits if changes_files => ToolDecision::Allow,
        AccessMode::AcceptEdits => ToolDecision::Ask,
        AccessMode::Plan if changes_files || kind == "execute" => ToolDecision::Deny(PLAN_REASON),
        AccessMode::Plan => ToolDecision::Ask,
        AccessMode::Auto if changes_files || matches!(kind, "execute" | "fetch") => ToolDecision::Deny(AUTO_BLOCKED_REASON),
        AccessMode::Auto => ToolDecision::Ask,
    }
}
