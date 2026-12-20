use crate::access_mode::AccessMode;
use crate::attachment::Attachment;
use crate::event::AgentEvent;
use crate::session::SessionInfo;
use std::sync::Arc;

pub type EventSink = Arc<dyn Fn(AgentEvent) + Send + Sync>;

pub trait Agent: Send + Sync {
    fn session(&self) -> SessionInfo;
    fn prompt_with(&self, text: &str, attachments: &[Attachment]) -> Result<(), String>;
    fn prompt(&self, text: &str) -> Result<(), String> {
        self.prompt_with(text, &[])
    }
    fn cancel(&self) -> Result<(), String>;
    fn set_option(&self, option_id: &str, value: &str) -> Result<SessionInfo, String>;
    fn answer_permission(&self, request_id: &str, option_id: &str) -> Result<(), String>;
    fn authenticate(&self, method_id: &str) -> Result<SessionInfo, String>;
    fn set_access_mode(&self, mode: AccessMode) -> Result<SessionInfo, String>;
    fn reset_always_allowed(&self) -> Result<SessionInfo, String> {
        Err("This agent keeps its own allow list.".into())
    }
    fn shutdown(&self);
}
