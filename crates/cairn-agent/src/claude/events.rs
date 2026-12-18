use cairn_agent_protocol::{
    ACCESS_MODES, AgentEvent, HelperCommand, PermissionRequest, PromptSupport, SessionInfo, SharedAccess, ToolDecision, ToolStatus, cairn_tool_name, decide_tool,
};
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

fn claude_session(session: SessionInfo) -> SessionInfo {
    SessionInfo { prompt_support: CLAUDE_READS, access_modes: ACCESS_MODES.to_vec(), ..session }
}

fn with_claude_reads(event: AgentEvent) -> AgentEvent {
    match event {
        AgentEvent::SessionReady { session } => AgentEvent::SessionReady { session: claude_session(session) },
        AgentEvent::SessionUpdated { session } => AgentEvent::SessionUpdated { session: claude_session(session) },
        other => other,
    }
}

pub fn observe(state: &mut ClaudeState, access: &SharedAccess, event: AgentEvent) -> Observed {
    let event = with_claude_reads(event);
    match &event {
        AgentEvent::SessionReady { session } | AgentEvent::SessionUpdated { session } => {
            access.set_mode(session.access_mode);
            state.session = session.clone();
        }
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

fn denial(access: &SharedAccess, request: &PermissionRequest) -> Option<&'static str> {
    let tool = &request.tool;
    let cairn_tool = tool.cairn_tool.as_deref().or_else(|| cairn_tool_name(&tool.title));
    match decide_tool(access.mode(), &tool.kind, cairn_tool, tool.input.as_ref()) {
        ToolDecision::Deny(reason) => Some(reason),
        _ => None,
    }
}

fn permission(state: &mut ClaudeState, access: &SharedAccess, request: PermissionRequest) -> Observed {
    let Some(reason) = denial(access, &request) else {
        state.permissions.insert(request.request_id.clone());
        return Observed { forward: vec![AgentEvent::PermissionRequested { request }], reply: None };
    };
    let reject = request.options.iter().find(|option| option.kind.rejects()).map(|option| option.id.clone());
    let reply = HelperCommand::AnswerPermission { request_id: request.request_id.clone(), option_id: reject.unwrap_or_else(|| "reject_once".into()) };
    let mut tool = request.tool;
    tool.status = ToolStatus::Declined;
    Observed { forward: vec![AgentEvent::PermissionAutoDenied { tool, reason: reason.to_string() }], reply: Some(reply) }
}
