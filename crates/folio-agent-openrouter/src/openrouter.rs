use crate::errors::ApiError;
use crate::history::SESSION_PREFIX;
use crate::http::{Api, read_error};
use crate::provider::{Provider, ReplyReader, TurnError};
use crate::request::chat_body;
use crate::session::AGENT_ID;
use crate::stream::{Completion, StreamPiece, StreamReader};
use crate::tools::{McpTool, function_tools};
use folio_agent_protocol::SetupIssue;
use serde_json::Value;
use std::collections::HashSet;
use std::io::BufRead;
use std::sync::atomic::AtomicBool;

pub struct OpenRouter {
    pub api: Api,
    /// The models that can look at pictures.
    pub picture_models: HashSet<String>,
}

impl From<ApiError> for TurnError {
    fn from(error: ApiError) -> Self {
        let text = error.friendly();
        let setup = error.setup_kind().map(|kind| SetupIssue::new(kind, text.clone()));
        Self { text, setup, retryable: error.retryable() }
    }
}

impl Provider for OpenRouter {
    fn agent_id(&self) -> &'static str {
        AGENT_ID
    }

    fn name(&self) -> &'static str {
        "OpenRouter"
    }

    fn session_prefix(&self) -> &'static str {
        SESSION_PREFIX
    }

    fn setup_hint(&self) -> &'static str {
        "Add or change your OpenRouter key in Settings → Agents."
    }

    fn request_body(&self, model: &str, _thinking: Option<&str>, system_prompt: &str, messages: &[Value], tools: &[McpTool]) -> Value {
        chat_body(model, system_prompt, messages, &function_tools(tools), self.takes_tool_pictures(model))
    }

    fn open_stream(&self, body: &Value, _stop: &AtomicBool) -> Result<Box<dyn BufRead + Send>, TurnError> {
        self.api.post_stream("/chat/completions", body).map_err(TurnError::from)
    }

    fn takes_tool_pictures(&self, model: &str) -> bool {
        self.picture_models.contains(model)
    }

    fn reader(&self) -> Box<dyn ReplyReader> {
        Box::new(StreamReader::default())
    }

    fn lost_connection(&self, error: &std::io::Error) -> TurnError {
        read_error(error).into()
    }

    fn reply_error(&self, message: &str) -> TurnError {
        ApiError::Status { code: 502, message: message.to_string() }.into()
    }
}

impl ReplyReader for StreamReader {
    fn feed_line(&mut self, line: &str) -> Vec<StreamPiece> {
        StreamReader::feed_line(self, line)
    }

    fn too_big(&self) -> bool {
        StreamReader::too_big(self)
    }

    fn finish(self: Box<Self>) -> Completion {
        StreamReader::finish(*self)
    }
}
