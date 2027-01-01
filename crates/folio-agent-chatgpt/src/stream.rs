use crate::request::NAMESPACE;
use crate::web_search;
use folio_agent_openrouter::{ApiUsage, Completion, ReplyReader, StreamPiece, ToolCall};
use serde_json::Value;

const MAX_REPLY_BYTES: usize = 4 * 1024 * 1024;
/// The kinds of output that Folio Note asked for and gives back later.
const KEPT_ITEMS: [&str; 4] = ["reasoning", "message", "function_call", web_search::CALL];

/// Reads one reply of the Responses API. It counts only when the stream says
/// `response.completed`; until then no tool call is given out.
#[derive(Default)]
pub struct ReplyStream {
    reply: Completion,
    size: usize,
    complete: bool,
}

fn text_of(value: &Value) -> String {
    value.as_str().unwrap_or_default().to_string()
}

fn tool_call(item: &Value) -> ToolCall {
    let name = text_of(&item["name"]);
    let name = match item["namespace"].as_str() {
        Some(other) if other != NAMESPACE => format!("{other}.{name}"),
        _ => name,
    };
    ToolCall { id: text_of(&item["call_id"]), name, arguments: text_of(&item["arguments"]) }
}

impl ReplyStream {
    fn add_text(&mut self, text: &str) -> Vec<StreamPiece> {
        if text.is_empty() {
            return Vec::new();
        }
        self.reply.text.push_str(text);
        vec![StreamPiece::Text(text.to_string())]
    }

    fn add_item(&mut self, item: &Value) -> Vec<StreamPiece> {
        let kind = item["type"].as_str().unwrap_or_default();
        if !KEPT_ITEMS.contains(&kind) {
            return Vec::new();
        }
        self.reply.output_items.push(item.clone());
        match kind {
            "function_call" => self.reply.tool_calls.push(tool_call(item)),
            "message" => return self.add_text(&web_search::missing_sources(item)),
            web_search::CALL => {
                self.reply.service_steps += 1;
                return vec![StreamPiece::Tool(web_search::finished_card(item))];
            }
            _ => {}
        }
        Vec::new()
    }

    fn cut_short(&mut self, reason: &str) {
        match reason {
            "max_output_tokens" => self.reply.finish_reason = Some("length".into()),
            "content_filter" => self.reply.finish_reason = Some("content_filter".into()),
            _ => return self.fail(""),
        }
        self.drop_items();
        self.complete = true;
    }

    fn fail(&mut self, code: &str) {
        self.reply.error = Some(if code.is_empty() { "reply_cut_off" } else { code }.to_string());
    }

    fn drop_items(&mut self) {
        self.reply.tool_calls.clear();
        self.reply.output_items.clear();
    }

    fn read_usage(&mut self, usage: &Value) {
        if let (Some(prompt_tokens), Some(completion_tokens)) = (usage["input_tokens"].as_u64(), usage["output_tokens"].as_u64()) {
            self.reply.usage = Some(ApiUsage { prompt_tokens, completion_tokens, cost: None });
        }
    }

    fn read_event(&mut self, event: &Value) -> Vec<StreamPiece> {
        let response = &event["response"];
        match event["type"].as_str().unwrap_or_default() {
            "response.output_text.delta" => return self.add_text(event["delta"].as_str().unwrap_or_default()),
            "response.refusal.delta" => {
                self.reply.finish_reason = Some("content_filter".into());
                return self.add_text(event["delta"].as_str().unwrap_or_default());
            }
            // A second message or thought starts a new paragraph.
            "response.output_item.added" if event["item"]["type"] == "message" && !self.reply.text.is_empty() => return self.add_text("\n\n"),
            "response.reasoning_summary_part.added" if event["summary_index"].as_u64() > Some(0) => return vec![StreamPiece::Reasoning("\n\n".into())],
            "response.reasoning_summary_text.delta" => return vec![StreamPiece::Reasoning(text_of(&event["delta"]))],
            "response.output_item.added" if event["item"]["type"] == web_search::CALL => return vec![StreamPiece::Tool(web_search::running_card(&event["item"]))],
            "response.output_item.done" => return self.add_item(&event["item"]),
            "response.completed" => {
                self.read_usage(&response["usage"]);
                self.complete = true;
            }
            "response.incomplete" => self.cut_short(response["incomplete_details"]["reason"].as_str().unwrap_or_default()),
            "response.failed" => self.fail(response["error"]["code"].as_str().unwrap_or_default()),
            "error" => self.fail(event["code"].as_str().or(event["error"]["code"].as_str()).unwrap_or_default()),
            _ => {}
        }
        Vec::new()
    }
}

impl ReplyReader for ReplyStream {
    fn feed_line(&mut self, line: &str) -> Vec<StreamPiece> {
        let Some(data) = line.strip_prefix("data:").map(str::trim) else { return Vec::new() };
        let Ok(event) = serde_json::from_str::<Value>(data) else { return Vec::new() };
        if event["type"] != "response.completed" {
            self.size += data.len();
        }
        self.read_event(&event)
    }

    fn too_big(&self) -> bool {
        self.size > MAX_REPLY_BYTES
    }

    fn finish(mut self: Box<Self>) -> Completion {
        if !self.complete && self.reply.error.is_none() {
            self.fail("");
        }
        // Without an id the answer of the tool could not be given back.
        if self.reply.tool_calls.iter().any(|call| call.id.is_empty()) {
            self.fail("");
        }
        if self.reply.error.is_some() {
            self.drop_items();
        }
        self.reply
    }
}
