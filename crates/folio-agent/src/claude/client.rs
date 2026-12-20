use super::events::{CLAUDE_READS, ClaudeState, observe};
use super::helper_path::helper_launch;
use crate::launch::SessionRequest;
use crate::mcp::folio_mcp_server;
use crate::system_prompt::FOLIO_SYSTEM_PROMPT;
use folio_agent_acp::{ChildProcess, LaunchSpec, last_line};
use folio_agent_protocol::*;
use std::path::Path;
use std::sync::{Arc, Mutex, MutexGuard, mpsc};
use std::time::Duration;

const READY_WAIT: Duration = Duration::from_secs(90);

struct Inner {
    process: ChildProcess,
    sink: EventSink,
    access: SharedAccess,
    state: Mutex<ClaudeState>,
}

impl Inner {
    fn state(&self) -> MutexGuard<'_, ClaudeState> {
        self.state.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
    }

    fn send(&self, command: &HelperCommand) -> Result<(), String> {
        let line = serde_json::to_string(command).map_err(|error| error.to_string())?;
        self.process.write_line(&line)
    }
}

pub struct ClaudeAgent {
    inner: Arc<Inner>,
}

impl ClaudeAgent {
    pub fn start(request: &SessionRequest, claude: &Path, mut env: Vec<(String, String)>, sink: EventSink) -> Result<Self, String> {
        let helper = helper_launch()?;
        env.push(("FOLIO_CLAUDE_PATH".into(), claude.to_string_lossy().into_owned()));
        Self::start_with(helper.program, helper.args, request, claude, env, sink)
    }

    pub fn start_with(
        program: std::path::PathBuf,
        args: Vec<String>,
        request: &SessionRequest,
        claude: &Path,
        env: Vec<(String, String)>,
        sink: EventSink,
    ) -> Result<Self, String> {
        let spec = LaunchSpec { program, args, cwd: request.work_dir.clone(), env };
        let (process, lines) = ChildProcess::spawn(&spec)?;
        let session = SessionInfo { agent: "claude".into(), prompt_support: CLAUDE_READS, access_mode: request.access.mode(), ..SessionInfo::default() };
        let state = Mutex::new(ClaudeState { session, ..ClaudeState::default() });
        let inner = Arc::new(Inner { process, sink, access: request.access.clone(), state });
        inner.send(&HelperCommand::Start(HelperStart {
            cwd: request.work_dir.clone(),
            claude_path: claude.to_path_buf(),
            resume: request.resume.clone(),
            fork_at: request.rewind_at.clone(),
            mcp_servers: vec![folio_mcp_server(&request.mcp_path, &request.data_dir)],
            system_prompt: FOLIO_SYSTEM_PROMPT.into(),
            access_mode: request.access.mode(),
        }))?;
        let (ready_sender, ready) = mpsc::channel();
        let reader = inner.clone();
        std::thread::spawn(move || read_events(reader, lines, ready_sender));
        match ready.recv_timeout(READY_WAIT) {
            Ok(Ok(())) => Ok(Self { inner }),
            Ok(Err(reason)) => Err(reason),
            Err(_) => {
                inner.process.kill();
                Err("Claude Code did not get ready in time. Sign in to Claude Code, then try again.".into())
            }
        }
    }
}

fn read_events(inner: Arc<Inner>, lines: mpsc::Receiver<String>, ready: mpsc::Sender<Result<(), String>>) {
    let mut exit_reason = None;
    for line in lines {
        let Ok(event) = serde_json::from_str::<AgentEvent>(&line) else { continue };
        if let AgentEvent::Exited { reason } = event {
            exit_reason = reason;
            continue;
        }
        let is_ready = matches!(event, AgentEvent::SessionReady { .. });
        let observed = observe(&mut inner.state(), &inner.access, event);
        if let Some(reply) = &observed.reply {
            let _ = inner.send(reply);
        }
        for event in observed.forward {
            (inner.sink)(event);
        }
        if is_ready {
            let _ = ready.send(Ok(()));
        }
    }
    let tail = inner.process.stderr_tail();
    let stderr = last_line(&tail.lock().map(|text| text.clone()).unwrap_or_default());
    let reason = exit_reason.or(Some(stderr).filter(|text| !text.is_empty())).unwrap_or_else(|| "Claude Code stopped.".into());
    let _ = ready.send(Err(reason.clone()));
    let _ = observe(&mut inner.state(), &inner.access, AgentEvent::Exited { reason: None });
    (inner.sink)(AgentEvent::Exited { reason: Some(reason) });
}

impl Agent for ClaudeAgent {
    fn session(&self) -> SessionInfo {
        self.inner.state().session.clone()
    }

    fn prompt_with(&self, text: &str, attachments: &[Attachment]) -> Result<(), String> {
        if text.trim().is_empty() {
            return Err("Write a message first".into());
        }
        check_attachments(attachments)?;
        let mut state = self.inner.state();
        if state.busy {
            return Err("Claude is still working. Stop it first.".into());
        }
        state.busy = true;
        drop(state);
        self.inner.send(&HelperCommand::Prompt { text: text.into(), attachments: attachments.to_vec() }).inspect_err(|_| self.inner.state().busy = false)
    }

    fn cancel(&self) -> Result<(), String> {
        self.inner.state().permissions.clear();
        self.inner.send(&HelperCommand::Cancel)
    }

    fn set_option(&self, option_id: &str, value: &str) -> Result<SessionInfo, String> {
        let session = self.session();
        let option = session.option(option_id).ok_or("Claude has no such setting")?;
        if !option.values.iter().any(|choice| choice.id == value) {
            return Err("Claude does not offer that choice".into());
        }
        self.inner.send(&HelperCommand::SetOption { option_id: option_id.into(), value: value.into() })?;
        let session = session.with_current(option_id, value);
        self.inner.state().session = session.clone();
        Ok(session)
    }

    fn answer_permission(&self, request_id: &str, option_id: &str) -> Result<(), String> {
        if !self.inner.state().permissions.remove(request_id) {
            return Err("That permission request is no longer waiting".into());
        }
        self.inner.send(&HelperCommand::AnswerPermission { request_id: request_id.into(), option_id: option_id.into() })
    }

    fn authenticate(&self, _method_id: &str) -> Result<SessionInfo, String> {
        Err("Sign in to Claude Code using the Sign in button, then start the chat again.".into())
    }

    fn set_access_mode(&self, mode: AccessMode) -> Result<SessionInfo, String> {
        self.inner.send(&HelperCommand::SetAccessMode { mode })?;
        self.inner.access.set_mode(mode);
        let mut state = self.inner.state();
        state.session.access_mode = mode;
        Ok(state.session.clone())
    }

    fn reset_always_allowed(&self) -> Result<SessionInfo, String> {
        self.inner.send(&HelperCommand::ResetAllowed)?;
        let mut state = self.inner.state();
        state.session.always_allowed.clear();
        Ok(state.session.clone())
    }

    fn shutdown(&self) {
        let _ = self.inner.send(&HelperCommand::Shutdown);
        self.inner.process.kill();
    }
}

impl Drop for ClaudeAgent {
    fn drop(&mut self) {
        self.inner.process.kill();
    }
}
