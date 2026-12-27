//! What the stand-in model does. The last message says it: `do=<task>`.
use crate::checks::mark;
use crate::openai::FakeOpenAi;
use crate::wire::{send_event, send_json, start_stream};
use serde_json::{Value, json};
use std::net::TcpStream;
use std::time::Duration;

const LIMIT: &str = "subscription_sharing_usage_limit_exceeded";

struct Asked {
    task: String,
    number: String,
    /// The thinking level the person picked, and the one that was sent.
    picked: String,
    level: String,
    /// What the tools of this turn answered so far.
    outputs: Vec<String>,
    page: i64,
    earlier: usize,
}

fn word(text: &str, key: &str) -> String {
    text.split_whitespace().find_map(|word| word.strip_prefix(key)).unwrap_or_default().to_string()
}

/// "Created page 7 …" gives 7.
fn page_number(text: &str) -> Option<i64> {
    text.split("Created page ").nth(1)?.split(' ').next()?.parse().ok()
}

fn read(body: &str) -> Asked {
    let body: Value = serde_json::from_str(body).unwrap_or_default();
    let input = body["input"].as_array().cloned().unwrap_or_default();
    let last = input.iter().rposition(|item| item["role"] == "user").unwrap_or(0);
    let text = input.get(last).map(|item| item["content"].to_string().replace('"', " ")).unwrap_or_default();
    let output = |item: &Value| item["output"].as_str().map(str::to_string);
    Asked {
        task: word(&text, "do="),
        number: word(&text, "n="),
        picked: word(&text, "think="),
        level: body["reasoning"]["effort"].as_str().unwrap_or("default").to_string(),
        outputs: input.iter().skip(last).filter_map(output).collect(),
        page: input.iter().filter_map(output).filter_map(|text| page_number(&text)).next_back().unwrap_or(1),
        earlier: input[..last].iter().filter(|item| item["role"] == "user").count(),
    }
}

fn say(text: &str) -> Vec<Value> {
    let half = text.len() / 2;
    let cut = (half..=text.len()).find(|at| text.is_char_boundary(*at)).unwrap_or(0);
    vec![
        json!({ "type": "response.output_text.delta", "delta": &text[..cut] }),
        json!({ "type": "response.output_text.delta", "delta": &text[cut..] }),
        json!({ "type": "response.output_item.done", "item": { "type": "message", "id": "m", "role": "assistant", "content": [{ "type": "output_text", "text": text }] } }),
        json!({ "type": "response.completed", "response": { "usage": { "input_tokens": 9, "output_tokens": 3 } } }),
    ]
}

fn call(user: usize, step: usize, asked: &Asked, name: &str, arguments: Value) -> Vec<Value> {
    let id = format!("call-{user}-{}-{step}", asked.number);
    vec![
        json!({ "type": "response.output_item.done", "item": { "type": "reasoning", "id": "r", "summary": [], "encrypted_content": format!("sealed {}", mark(user)) } }),
        json!({ "type": "response.output_item.done", "item": { "type": "function_call", "call_id": id, "namespace": "folio", "name": name, "arguments": arguments.to_string() } }),
        json!({ "type": "response.completed", "response": {} }),
    ]
}

fn events(user: usize, asked: &Asked) -> Vec<Value> {
    let (me, step) = (mark(user), asked.outputs.len());
    let last = asked.outputs.last().cloned().unwrap_or_default();
    match (asked.task.as_str(), step) {
        ("work", 0) => call(user, step, asked, "list_spaces", json!({})),
        ("work", 1) => call(user, step, asked, "create_page", json!({ "space_id": 1, "title": format!("{me} page"), "markdown": format!("{me} first line") })),
        ("work", 2) => call(user, step, asked, "read_page", json!({ "page_id": page_number(&last).unwrap_or(0) })),
        ("approve", 0) => call(user, step, asked, "append_to_page", json!({ "page_id": asked.page, "markdown": format!("{me} approved-{}", asked.number) })),
        ("deny", 0) => call(user, step, asked, "append_to_page", json!({ "page_id": asked.page, "markdown": format!("{me} denied-{}", asked.number) })),
        ("drop", _) => vec![json!({ "type": "response.output_text.delta", "delta": format!("{me} half") })],
        ("limit", _) if user % 2 == 0 => vec![json!({ "type": "response.failed", "response": { "error": { "code": LIMIT } } })],
        _ => say(&format!("{me} answer: {last}")),
    }
}

impl FakeOpenAi {
    pub fn reply(&self, user: usize, body: &str, stream: &mut TcpStream) {
        let asked = read(body);
        if asked.task == "again" && asked.earlier == 0 {
            self.problem(format!("user {user} came back and the conversation was gone"));
        }
        if asked.picked != asked.level {
            self.problem(format!("user {user} picked the thinking level {:?} and {:?} was sent", asked.picked, asked.level));
        }
        // The first try finds a busy server, the next one does not.
        let busy = if asked.task.starts_with("busy") { self.book().busy.insert(format!("{user} {}", asked.number)) } else { false };
        match asked.task.as_str() {
            "busy429" if busy => return send_json(stream, 429, r#"{"error":{"code":"rate_limit_exceeded"}}"#),
            "busy503" if busy => return send_json(stream, 503, r#"{"detail":"busy"}"#),
            "limit" if user % 2 == 1 => return send_json(stream, 429, &json!({ "error": { "code": LIMIT } }).to_string()),
            _ => start_stream(stream),
        }
        if asked.task == "stop" {
            return self.never_finish(user, stream);
        }
        for event in events(user, &asked) {
            send_event(stream, &event);
            std::thread::sleep(Duration::from_millis(3));
        }
    }

    /// Half of these talk on and on, the others fall silent for a while.
    fn never_finish(&self, user: usize, stream: &mut TcpStream) {
        let event = json!({ "type": "response.output_text.delta", "delta": format!("{} … ", mark(user)) });
        if user % 2 == 0 {
            send_event(stream, &event);
            return std::thread::sleep(Duration::from_secs(3));
        }
        for _ in 0..400 {
            if !send_event(stream, &event) {
                return;
            }
            std::thread::sleep(Duration::from_millis(30));
        }
        self.problem(format!("user {user} stopped, and the reply was still read 12 seconds later"));
    }
}
