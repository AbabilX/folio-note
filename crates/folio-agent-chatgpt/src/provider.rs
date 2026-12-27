use crate::agent::AGENT_ID;
use crate::chatgpt::ChatGpt;
use crate::http::{stream_agent, trouble_of};
use crate::request::request_body;
use crate::stream::ReplyStream;
use crate::trouble::Trouble;
use folio_agent_openrouter::{McpTool, Provider, ReplyReader, TurnError};
use serde_json::{Value, json};
use std::io::{BufRead, BufReader, Read};
use std::sync::atomic::{AtomicBool, Ordering};

/// Far more than any reply. Stops a stream that never ends a line.
const MAX_STREAM_BYTES: u64 = 64 * 1024 * 1024;

type Lines = Box<dyn BufRead + Send>;

pub struct ChatGptProvider {
    pub account: ChatGpt,
    pub responses_url: String,
    /// Set once a model turned down the request for reasoning summaries.
    pub without_summaries: AtomicBool,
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
        request_body(model, thinking, system_prompt, messages, tools)
    }

    fn open_stream(&self, body: &Value, stop: &AtomicBool) -> Result<Lines, TurnError> {
        let plain = without_summary(body);
        if self.without_summaries.load(Ordering::SeqCst) {
            return self.ask(&plain, stop).map_err(|trouble| trouble.told());
        }
        let answer = self.ask(body, stop).or_else(|trouble| {
            if !trouble.is_about_summaries() {
                return Err(trouble);
            }
            self.without_summaries.store(true, Ordering::SeqCst);
            self.ask(&plain, stop)
        });
        answer.map_err(|trouble| trouble.told())
    }

    fn takes_tool_pictures(&self) -> bool {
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
