use cairn_agent_protocol::{AgentEvent, HelperCommand, NotesAccess, PermissionRequest, PromptSupport, SessionInfo, ToolStatus};
use std::collections::HashSet;

pub const CLAUDE_READS: PromptSupport = PromptSupport { images: true, pdfs: true };

#[derive(Default)]
pub struct ClaudeState {
    pub session: SessionInfo,
    pub busy: bool,
    pub permissions: HashSet<String>,
}

pub struct Observed {
    pub forward: Vec<AgentEvent>,
    pub reply: Option<HelperCommand>,
}

fn with_claude_reads(event: AgentEvent) -> AgentEvent {
    match event {
        AgentEvent::SessionReady { session } => AgentEvent::SessionReady { session: SessionInfo { prompt_support: CLAUDE_READS, ..session } },
        AgentEvent::SessionUpdated { session } => AgentEvent::SessionUpdated { session: SessionInfo { prompt_support: CLAUDE_READS, ..session } },
        other => other,
    }
}

pub fn observe(state: &mut ClaudeState, access: &NotesAccess, event: AgentEvent) -> Observed {
    let event = with_claude_reads(event);
    match &event {
        AgentEvent::SessionReady { session } | AgentEvent::SessionUpdated { session } => state.session = session.clone(),
        AgentEvent::SessionStarted { session_id } => state.session.session_id = Some(session_id.clone()),
        AgentEvent::TurnStarted => state.busy = true,
        AgentEvent::TurnEnded { .. } | AgentEvent::Exited { .. } => {
            state.busy = false;
            state.permissions.clear();
        }
        AgentEvent::PermissionRequested { request } => return permission(state, access, request.clone()),
        _ => {}
    }
    Observed { forward: vec![event], reply: None }
}

fn permission(state: &mut ClaudeState, access: &NotesAccess, request: PermissionRequest) -> Observed {
    let names = [Some(request.tool.title.as_str()), request.tool.cairn_tool.as_deref(), Some(request.tool.id.as_str())];
    let Some(reason) = access.denial(names.into_iter().flatten()) else {
        state.permissions.insert(request.request_id.clone());
        return Observed { forward: vec![AgentEvent::PermissionRequested { request }], reply: None };
    };
    let reject = request.options.iter().find(|option| option.kind.rejects()).map(|option| option.id.clone());
    let reply = HelperCommand::AnswerPermission { request_id: request.request_id.clone(), option_id: reject.unwrap_or_else(|| "reject_once".into()) };
    let mut tool = request.tool;
    tool.status = ToolStatus::Declined;
    Observed { forward: vec![AgentEvent::PermissionAutoDenied { tool, reason: reason.to_string() }], reply: Some(reply) }
}
