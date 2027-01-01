use std::collections::VecDeque;
use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::{Arc, Mutex};
use std::time::Duration;

pub enum Reply {
    Stream(Vec<String>),
    Status(u16, String),
    Hang(Vec<String>),
}

#[derive(Clone, Debug)]
pub struct Seen {
    pub method: String,
    pub path: String,
    pub auth: String,
    pub body: String,
}

#[derive(Clone)]
pub struct FakeServer {
    pub base: String,
    pub seen: Arc<Mutex<Vec<Seen>>>,
    replies: Arc<Mutex<VecDeque<Reply>>>,
}

pub const MODELS: &str = r#"{"data":[{"id":"anthropic/claude-sonnet-4.5","name":"Claude Sonnet 4.5","context_length":200000,"supported_parameters":["tools"]},{"id":"openai/gpt-5","name":"GPT-5","context_length":400000,"architecture":{"input_modalities":["text","image"]},"supported_parameters":["tools"]}]}"#;

pub fn data(chunk: &str) -> String {
    format!("data: {chunk}")
}

pub fn text_reply(text: &str) -> Reply {
    Reply::Stream(vec![
        data(&format!(r#"{{"choices":[{{"delta":{{"content":"{text}"}}}}]}}"#)),
        data(r#"{"choices":[{"delta":{},"finish_reason":"stop"}],"usage":{"prompt_tokens":10,"completion_tokens":2,"cost":0.001}}"#),
        "data: [DONE]".into(),
    ])
}

pub fn tool_reply(id: &str, name: &str, arguments: &str) -> Reply {
    let arguments = arguments.replace('"', "\\\"");
    Reply::Stream(vec![
        data(&format!(r#"{{"choices":[{{"delta":{{"tool_calls":[{{"index":0,"id":"{id}","type":"function","function":{{"name":"{name}","arguments":"{arguments}"}}}}]}}}}]}}"#)),
        data(r#"{"choices":[{"delta":{},"finish_reason":"tool_calls"}]}"#),
        "data: [DONE]".into(),
    ])
}

impl FakeServer {
    pub fn start(replies: Vec<Reply>) -> Self {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let base = format!("http://{}/api/v1", listener.local_addr().unwrap());
        let server = FakeServer { base, seen: Arc::default(), replies: Arc::new(Mutex::new(replies.into())) };
        let worker = server.clone();
        std::thread::spawn(move || {
            for stream in listener.incoming().map_while(Result::ok) {
                let worker = worker.clone();
                std::thread::spawn(move || worker.answer(stream));
            }
        });
        server
    }

    pub fn chat_requests(&self) -> Vec<Seen> {
        self.seen.lock().unwrap().iter().filter(|seen| seen.path.ends_with("/chat/completions")).cloned().collect()
    }

    fn answer(&self, mut stream: TcpStream) {
        let mut reader = BufReader::new(stream.try_clone().unwrap());
        let mut first = String::new();
        reader.read_line(&mut first).unwrap();
        let mut parts = first.split_whitespace();
        let method = parts.next().unwrap_or("").to_string();
        let path = parts.next().unwrap_or("").to_string();
        let (mut length, mut auth) = (0, String::new());
        loop {
            let mut line = String::new();
            reader.read_line(&mut line).unwrap();
            let line = line.trim_end().to_string();
            if line.is_empty() {
                break;
            }
            let lower = line.to_ascii_lowercase();
            if let Some(value) = lower.strip_prefix("content-length:") {
                length = value.trim().parse().unwrap_or(0);
            }
            if lower.starts_with("authorization:") {
                auth = line["authorization:".len()..].trim().to_string();
            }
        }
        let mut body = vec![0; length];
        reader.read_exact(&mut body).unwrap();
        let body = String::from_utf8_lossy(&body).to_string();
        self.seen.lock().unwrap().push(Seen { method, path: path.clone(), auth, body });
        let reply = if path.ends_with("/models") {
            Reply::Status(200, MODELS.into())
        } else {
            self.replies.lock().unwrap().pop_front().unwrap_or(Reply::Status(500, "no reply left".into()))
        };
        send(&mut stream, reply);
    }
}

fn send(stream: &mut TcpStream, reply: Reply) {
    match reply {
        Reply::Status(code, body) => {
            let head = format!("HTTP/1.1 {code} X\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n", body.len());
            let _ = stream.write_all(head.as_bytes());
            let _ = stream.write_all(body.as_bytes());
        }
        Reply::Stream(lines) | Reply::Hang(lines) if lines.is_empty() => drop(lines),
        Reply::Stream(lines) => write_stream(stream, &lines),
        Reply::Hang(lines) => {
            write_stream(stream, &lines);
            std::thread::sleep(Duration::from_secs(8));
        }
    }
}

fn write_stream(stream: &mut TcpStream, lines: &[String]) {
    let _ = stream.write_all(b"HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\nConnection: close\r\n\r\n");
    for line in lines {
        let _ = stream.write_all(format!("{line}\n\n").as_bytes());
        let _ = stream.flush();
    }
}
