use folio_agent_protocol::ToolCard;
use serde_json::Value;

const MAX_REPLY_BYTES: usize = 4 * 1024 * 1024;

#[derive(Clone, Debug, PartialEq)]
pub enum StreamPiece {
    Text(String),
    Reasoning(String),
    /// A step the service does itself, like a web search.
    Tool(ToolCard),
    Done,
}

#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct ToolCall {
    pub id: String,
    pub name: String,
    pub arguments: String,
}

#[derive(Clone, Debug, Default, PartialEq)]
pub struct ApiUsage {
    pub prompt_tokens: u64,
    pub completion_tokens: u64,
    pub cost: Option<f64>,
}

#[derive(Clone, Debug, Default, PartialEq)]
pub struct Completion {
    pub text: String,
    pub tool_calls: Vec<ToolCall>,
    pub finish_reason: Option<String>,
    pub usage: Option<ApiUsage>,
    pub error: Option<String>,
    /// The reply as the service wrote it, for a service that wants it back in
    /// the next request (encrypted reasoning). Empty for the others.
    pub output_items: Vec<Value>,
    /// How many steps the service did itself.
    pub service_steps: usize,
}

#[derive(Default)]
pub struct StreamReader {
    done: Completion,
    calls: Vec<(u64, ToolCall)>,
}

impl StreamReader {
    pub fn feed_line(&mut self, line: &str) -> Vec<StreamPiece> {
        let Some(data) = line.strip_prefix("data:").map(str::trim) else {
            return Vec::new();
        };
        if data == "[DONE]" {
            return vec![StreamPiece::Done];
        }
        let Ok(chunk) = serde_json::from_str::<Value>(data) else {
            return Vec::new();
        };
        if !chunk.is_object() {
            return Vec::new();
        }
        self.read_meta(&chunk);
        let delta = &chunk["choices"][0]["delta"];
        let mut pieces = Vec::new();
        if let Some(text) = delta["reasoning"].as_str().filter(|text| !text.is_empty()) {
            pieces.push(StreamPiece::Reasoning(text.to_string()));
        }
        if let Some(text) = delta["content"].as_str().filter(|text| !text.is_empty()) {
            self.done.text.push_str(text);
            pieces.push(StreamPiece::Text(text.to_string()));
        }
        for call in delta["tool_calls"].as_array().into_iter().flatten() {
            self.add_call_piece(call);
        }
        pieces
    }

    fn read_meta(&mut self, chunk: &Value) {
        if let Some(reason) = chunk["choices"][0]["finish_reason"].as_str() {
            self.done.finish_reason = Some(reason.to_string());
        }
        if let Some(message) = chunk["error"]["message"].as_str() {
            self.done.error = Some(message.chars().take(200).collect());
        }
        let usage = &chunk["usage"];
        if usage.is_object() {
            self.done.usage = Some(ApiUsage {
                prompt_tokens: usage["prompt_tokens"].as_u64().unwrap_or(0),
                completion_tokens: usage["completion_tokens"].as_u64().unwrap_or(0),
                cost: usage["cost"].as_f64(),
            });
        }
    }

    fn add_call_piece(&mut self, piece: &Value) {
        let index = piece["index"].as_u64().unwrap_or(self.calls.len() as u64);
        let position = match self.calls.iter().position(|(known, _)| *known == index) {
            Some(position) => position,
            None => {
                self.calls.push((index, ToolCall::default()));
                self.calls.len() - 1
            }
        };
        let call = &mut self.calls[position].1;
        if let Some(id) = piece["id"].as_str().filter(|id| !id.is_empty()) {
            call.id = id.to_string();
        }
        if let Some(name) = piece["function"]["name"].as_str() {
            call.name.push_str(name);
        }
        if let Some(arguments) = piece["function"]["arguments"].as_str() {
            call.arguments.push_str(arguments);
        }
    }

    pub fn too_big(&self) -> bool {
        let calls: usize = self.calls.iter().map(|(_, call)| call.arguments.len() + call.name.len()).sum();
        self.done.text.len() + calls > MAX_REPLY_BYTES
    }

    pub fn finish(mut self) -> Completion {
        for (index, (_, mut call)) in self.calls.drain(..).enumerate() {
            if call.id.is_empty() {
                call.id = format!("call_{index}");
            }
            self.done.tool_calls.push(call);
        }
        self.done
    }
}
