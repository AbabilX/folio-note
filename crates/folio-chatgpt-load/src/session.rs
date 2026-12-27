use crate::World;
use crate::checks::{foreign_mark, has_token, mark};
use folio_agent_chatgpt::{ChatGptConfig, start_chatgpt};
use folio_agent_openrouter::{McpTools, ToolAgent};
use folio_agent_protocol::*;
use serde_json::json;
use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::sync::{Arc, mpsc};
use std::time::Duration;

/// People change how hard the model thinks from turn to turn.
const LEVELS: [&str; 4] = ["default", "low", "high", "xhigh"];
const EVENT_WAIT: Duration = Duration::from_secs(60);

/// How the person answers when the agent asks, and whether they press Stop.
#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Person {
    Allows,
    Denies,
    Stops,
}

/// One open thread, with an eye on every event.
pub struct Session {
    agent: ToolAgent,
    events: mpsc::Receiver<AgentEvent>,
    user: usize,
    allowed: HashSet<String>,
}

pub struct Ended {
    pub status: TurnStatus,
    pub action: Option<String>,
    pub text: String,
}

pub fn mcp_server(world: &World, dir: &Path) -> McpServer {
    McpServer { name: "folio".into(), command: world.mcp.clone(), args: vec!["--data-dir".into(), dir.to_string_lossy().into_owned()] }
}

/// The page as Folio Note has it, read by a `folio-mcp` of its own.
pub fn saved_page(world: &World, dir: &Path) -> Result<String, String> {
    let tools = McpTools::start(&mcp_server(world, dir), dir)?;
    let page = tools.call("read_page", json!({ "page_id": 1 }), false);
    tools.stop();
    page.map(|output| output.text)
}

impl Session {
    pub fn open(world: &World, dir: &Path, work_dir: PathBuf, user: usize, resume: Option<String>) -> Result<Self, String> {
        std::fs::create_dir_all(&work_dir).map_err(|error| error.to_string())?;
        let (sender, events) = mpsc::channel();
        let config = ChatGptConfig {
            addresses: world.openai.addresses(),
            data_dir: dir.to_path_buf(),
            system_prompt: "You help with notes".into(),
            work_dir,
            mcp_server: mcp_server(world, dir),
            resume,
            rewind_at: None,
            access: SharedAccess::new(AccessMode::Manual),
        };
        let agent = start_chatgpt(config, Arc::new(move |event| drop(sender.send(event))))?;
        Ok(Self { agent, events, user, allowed: HashSet::new() })
    }

    pub fn id(&self) -> Option<String> {
        self.agent.session().session_id
    }

    /// Nothing may come between two turns.
    pub fn is_quiet(&self) -> Result<(), String> {
        let late: Vec<AgentEvent> = self.events.try_iter().filter(|event| !matches!(event, AgentEvent::SessionStarted { .. } | AgentEvent::SessionReady { .. })).collect();
        if late.is_empty() { Ok(()) } else { Err(format!("events after the end of a turn: {late:?}")) }
    }

    pub fn turn(&mut self, task: &str, number: usize, person: Person) -> Result<Ended, String> {
        self.is_quiet()?;
        let level = LEVELS[(self.user + number) % LEVELS.len()];
        self.agent.set_option("thought_level", level)?;
        self.agent.prompt(&format!("{} do={task} n={number} think={level}", mark(self.user)))?;
        let mut ended = Ended { status: TurnStatus::Failed, action: None, text: String::new() };
        loop {
            let event = self.events.recv_timeout(EVENT_WAIT).map_err(|_| format!("the turn {task} never ended"))?;
            self.look_at(&event)?;
            match event {
                AgentEvent::MessageDelta { text, .. } => {
                    ended.text.push_str(&text);
                    if person == Person::Stops {
                        self.agent.cancel()?;
                    }
                }
                AgentEvent::PermissionRequested { request } => {
                    let answer = if person == Person::Allows { "allow_once" } else { "reject_once" };
                    if person == Person::Allows {
                        self.allowed.insert(request.tool.id.clone());
                    }
                    self.agent.answer_permission(&request.request_id, answer)?;
                }
                AgentEvent::SetupNeeded { issue } => ended.action = issue.action,
                AgentEvent::TurnEnded { end } => {
                    ended.status = end.status;
                    return Ok(ended);
                }
                _ => {}
            }
        }
    }

    fn look_at(&self, event: &AgentEvent) -> Result<(), String> {
        let text = format!("{event:?}");
        if let Some(other) = foreign_mark(&text, self.user) {
            return Err(format!("an event shows {other}"));
        }
        if has_token(&text) {
            return Err(format!("an event shows a token: {text}"));
        }
        if let AgentEvent::Tool { tool } = event {
            let writes = !FOLIO_READ_TOOLS.contains(&tool.folio_tool.as_deref().unwrap_or_default());
            let runs = matches!(tool.status, ToolStatus::Running | ToolStatus::Completed);
            if writes && runs && !self.allowed.contains(&tool.id) {
                return Err(format!("{} ran without being allowed", tool.title));
            }
        }
        Ok(())
    }

    pub fn close(self) -> Result<(), String> {
        std::thread::sleep(Duration::from_millis(20));
        self.is_quiet()?;
        self.agent.shutdown();
        self.is_quiet()
    }
}
