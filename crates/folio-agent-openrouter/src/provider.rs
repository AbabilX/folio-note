use crate::stream::Completion;
use crate::stream::StreamPiece;
use crate::tools::McpTool;
use folio_agent_protocol::SetupIssue;
use serde_json::Value;
use std::io::BufRead;
use std::sync::atomic::AtomicBool;

/// Why a turn could not go on, in words for the person.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct TurnError {
    pub text: String,
    pub setup: Option<SetupIssue>,
    pub retryable: bool,
}

impl TurnError {
    pub fn new(text: impl Into<String>) -> Self {
        Self { text: text.into(), setup: None, retryable: false }
    }
}

/// Everything in which one AI service differs from another. The turn loop
/// (history, tools, permissions, stop, rewind) is the same for all of them.
pub trait Provider: Send + Sync {
    fn agent_id(&self) -> &'static str;
    fn name(&self) -> &'static str;
    /// How the ids of its conversations start.
    fn session_prefix(&self) -> &'static str;
    /// Where to sign in or change the key.
    fn setup_hint(&self) -> &'static str;
    /// `thinking` is the picked thinking level, None for the service's own.
    fn request_body(&self, model: &str, thinking: Option<&str>, system_prompt: &str, messages: &[Value], tools: &[McpTool]) -> Value;
    /// Sends the request once. `stop` is set when the person stopped the turn.
    fn open_stream(&self, body: &Value, stop: &AtomicBool) -> Result<Box<dyn BufRead + Send>, TurnError>;
    /// Whether a tool can show the model a picture. Otherwise it is only named.
    fn takes_tool_pictures(&self, _model: &str) -> bool {
        false
    }
    fn reader(&self) -> Box<dyn ReplyReader>;
    fn lost_connection(&self, error: &std::io::Error) -> TurnError;
    /// The words for `Completion::error`.
    fn reply_error(&self, message: &str) -> TurnError;
}

/// Reads one streamed reply, line by line.
pub trait ReplyReader {
    fn feed_line(&mut self, line: &str) -> Vec<StreamPiece>;
    fn too_big(&self) -> bool;
    fn finish(self: Box<Self>) -> Completion;
}
