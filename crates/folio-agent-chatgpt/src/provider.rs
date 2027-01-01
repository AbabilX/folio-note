use crate::agent::AGENT_ID;
use crate::chatgpt::ChatGpt;
use crate::http::{stream_agent, trouble_of};
use crate::request::request_body;
use crate::stream::ReplyStream;
use crate::trouble::Trouble;
use crate::web_search;
use folio_agent_openrouter::{McpTool, Provider, ReplyReader, TurnError};
use folio_agent_protocol::SharedAccess;
use serde_json::{Value, json};
use std::collections::HashSet;
use std::io::{BufRead, BufReader, Read};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Mutex, MutexGuard};

/// Far more than any reply. Stops a stream that never ends a line.
const MAX_STREAM_BYTES: u64 = 64 * 1024 * 1024;

type Lines = Box<dyn BufRead + Send>;

pub struct ChatGptProvider {
    account: ChatGpt,
    responses_url: String,
    /// Set once a model turned down the request for reasoning summaries.
    without_summaries: AtomicBool,
    access: SharedAccess,
    /// Models that answered only once web search was left out.
    without_search: Mutex<HashSet<String>>,
}

/// The same request without asking for a summary of the thinking. A picked
/// thinking level stays.
fn without_summary(body: &Value) -> Value {
    let mut plain = body.clone();
    let level = body["reasoning"]["effort"].clone();
    if level.is_null() {
        plain.as_object_mut().map(|fields| fields.remove("reasoning"));
    } else {
        plain["reasoning"] = json!({ "effort": level });
    }
    plain
}

impl ChatGptProvider {
    pub fn new(account: ChatGpt, responses_url: String, access: SharedAccess) -> Self {
        Self { account, responses_url, without_summaries: AtomicBool::new(false), access, without_search: Mutex::default() }
    }

    fn models_without_search(&self) -> MutexGuard<'_, HashSet<String>> {
        self.without_search.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
    }

    fn remember_without_search(&self, model: &Value) {
        self.models_without_search().insert(model.as_str().unwrap_or_default().to_string());
    }

    fn ask(&self, body: &Value, stop: &AtomicBool) -> Result<Lines, Trouble> {
        let text = body.to_string();
        self.account.with_token(|token| {
            // Renewing the token can take a while. Nothing is sent after Stop.
            if stop.load(Ordering::SeqCst) {
                return Err(Trouble::Broken);
            }
            let request = stream_agent().post(&self.responses_url).set("Authorization", &format!("Bearer {token}"));
            let response = request.set("Content-Type", "application/json").set("Accept", "text/event-stream").send_string(&text).map_err(trouble_of)?;
            if response.status() != 200 {
                return Err(Trouble::Broken);
            }
            Ok(Box::new(BufReader::new(response.into_reader().take(MAX_STREAM_BYTES))) as Lines)
        })
    }
}

impl Provider for ChatGptProvider {
    fn agent_id(&self) -> &'static str {
        AGENT_ID
    }

    fn name(&self) -> &'static str {
        "ChatGPT"
    }

    fn session_prefix(&self) -> &'static str {
        "gpt"
    }

    fn setup_hint(&self) -> &'static str {
        "Continue with ChatGPT in Settings → Agents."
    }

    fn request_body(&self, model: &str, thinking: Option<&str>, system_prompt: &str, messages: &[Value], tools: &[McpTool]) -> Value {
        let mut body = request_body(model, thinking, system_prompt, messages, tools);
        if !self.models_without_search().contains(model) {
            web_search::add_to(&mut body, self.access.mode());
        }
        body
    }

    fn open_stream(&self, body: &Value, stop: &AtomicBool) -> Result<Lines, TurnError> {
        let mut body = if self.without_summaries.load(Ordering::SeqCst) { without_summary(body) } else { body.clone() };
        let offered_search = web_search::is_in(&body);
        // Each refusal takes one thing out of the request, so this ends.
        loop {
            match self.ask(&body, stop) {
                Ok(lines) => {
                    if offered_search && !web_search::is_in(&body) {
                        self.remember_without_search(&body["model"]);
                    }
                    return Ok(lines);
                }
                Err(trouble) if trouble.is_about_summaries() && body["reasoning"]["summary"].is_string() => {
                    self.without_summaries.store(true, Ordering::SeqCst);
                    body = without_summary(&body);
                }
                Err(trouble) if trouble.is_about_tools() && web_search::is_in(&body) => web_search::remove_from(&mut body),
                Err(trouble) => return Err(trouble.told()),
            }
        }
    }

    fn takes_tool_pictures(&self, _model: &str) -> bool {
        true
    }

    fn reader(&self) -> Box<dyn ReplyReader> {
        Box::new(ReplyStream::default())
    }

    fn lost_connection(&self, error: &std::io::Error) -> TurnError {
        Trouble::from_reading(error).told()
    }

    fn reply_error(&self, message: &str) -> TurnError {
        Trouble::in_stream(message).told()
    }
}
