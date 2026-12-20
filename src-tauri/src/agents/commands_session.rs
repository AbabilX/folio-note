use super::paths::{data_dir, secrets_dir, threads_dir};
use super::sessions::{AgentSessions, SessionEntry, channel_sink, replace_channel};
use super::threads::{self, is_thread_id};
use folio_agent::{SessionRequest, private_dir, start_session as launch};
use folio_agent_protocol::{AccessMode, AgentEvent, Attachment, Rewind, SessionInfo, SharedAccess};
use std::sync::{Arc, Mutex};
use tauri::ipc::Channel;
use tauri::{AppHandle, State};

const MAX_PROMPT_CHARS: usize = 100_000;

fn resume_id(app: &AppHandle, thread_id: &str, agent: &str) -> Option<String> {
    let thread = threads::load(&threads_dir(app).ok()?, thread_id).ok()?;
    (thread.agent == agent && !thread.session_id.trim().is_empty()).then_some(thread.session_id)
}

fn start_point(app: &AppHandle, thread_id: &str, agent: &str, rewind: Option<Rewind>) -> Result<(Option<String>, Option<String>), String> {
    let Some(point) = rewind else { return Ok((resume_id(app, thread_id, agent), None)) };
    point.check()?;
    Ok(match point {
        Rewind::Fresh => (None, None),
        Rewind::To { session_id, checkpoint } => (Some(session_id), Some(checkpoint)),
    })
}

#[tauri::command(async)]
pub fn start_session(
    app: AppHandle,
    sessions: State<'_, AgentSessions>,
    agent: String,
    thread_id: String,
    access_mode: AccessMode,
    rewind: Option<Rewind>,
    events: Channel<AgentEvent>,
) -> Result<SessionInfo, String> {
    if !is_thread_id(&thread_id) {
        return Err("That thread id is not valid".into());
    }
    sessions.close(&thread_id);
    let threads_dir = threads_dir(&app)?;
    let (resume, rewind_at) = start_point(&app, &thread_id, &agent, rewind)?;
    let request = SessionRequest {
        resume,
        rewind_at,
        agent_id: agent,
        data_dir: data_dir(&app)?,
        work_dir: private_dir(&threads_dir.join("work").join(&thread_id))?,
        mcp_path: super::mcp_path::resolve()?,
        secrets_dir: secrets_dir(&app)?,
        access: SharedAccess::new(access_mode),
    };
    let channel = Arc::new(Mutex::new(Some(events)));
    let agent: Arc<dyn folio_agent_protocol::Agent> = Arc::from(launch(&request, channel_sink(&channel))?);
    let session = agent.session();
    sessions.insert(&thread_id, SessionEntry { agent, channel });
    Ok(session)
}

#[tauri::command]
pub fn send_prompt(
    sessions: State<'_, AgentSessions>,
    thread_id: String,
    text: String,
    attachments: Option<Vec<Attachment>>,
    events: Channel<AgentEvent>,
) -> Result<(), String> {
    if text.chars().count() > MAX_PROMPT_CHARS {
        return Err("This message is too long. Attach fewer pages.".into());
    }
    let entry = sessions.get(&thread_id)?;
    replace_channel(&entry.channel, events);
    entry.agent.prompt_with(&text, &attachments.unwrap_or_default())
}

#[tauri::command]
pub fn cancel(sessions: State<'_, AgentSessions>, thread_id: String) -> Result<(), String> {
    sessions.get(&thread_id)?.agent.cancel()
}

#[tauri::command(async)]
pub fn set_option(sessions: State<'_, AgentSessions>, thread_id: String, option_id: String, value: String) -> Result<SessionInfo, String> {
    sessions.get(&thread_id)?.agent.set_option(&option_id, &value)
}

#[tauri::command(async)]
pub fn set_access_mode(sessions: State<'_, AgentSessions>, thread_id: String, mode: AccessMode) -> Result<SessionInfo, String> {
    sessions.get(&thread_id)?.agent.set_access_mode(mode)
}

#[tauri::command(async)]
pub fn reset_always_allowed(sessions: State<'_, AgentSessions>, thread_id: String) -> Result<SessionInfo, String> {
    sessions.get(&thread_id)?.agent.reset_always_allowed()
}

#[tauri::command]
pub fn respond_permission(sessions: State<'_, AgentSessions>, thread_id: String, request_id: String, option_id: String) -> Result<(), String> {
    sessions.get(&thread_id)?.agent.answer_permission(&request_id, &option_id)
}

#[tauri::command(async)]
pub fn authenticate(sessions: State<'_, AgentSessions>, thread_id: String, method_id: String) -> Result<SessionInfo, String> {
    sessions.get(&thread_id)?.agent.authenticate(&method_id)
}

#[tauri::command]
pub fn close_session(sessions: State<'_, AgentSessions>, thread_id: String) {
    sessions.close(&thread_id);
}
