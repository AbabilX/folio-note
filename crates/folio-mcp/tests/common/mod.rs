#![allow(dead_code)]

pub mod databases;
pub mod fixtures;
pub mod office;

use serde_json::{Value, json};
use std::io::{BufRead, BufReader, Write};
use std::path::PathBuf;
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::mpsc::{Receiver, channel};
use std::time::Duration;

static NEXT_DIR: AtomicUsize = AtomicUsize::new(0);

pub struct Folio {
    child: Child,
    stdin: ChildStdin,
    replies: Receiver<String>,
    next_id: i64,
    pub data_dir: PathBuf,
}

fn fresh_dir() -> PathBuf {
    let number = NEXT_DIR.fetch_add(1, Ordering::SeqCst);
    let name = format!("folio-mcp-test-{}-{number}", std::process::id());
    let dir = std::env::temp_dir().join(name);
    let _ = std::fs::remove_dir_all(&dir);
    dir
}

impl Folio {
    pub fn start() -> Self {
        Self::start_in(fresh_dir())
    }

    fn start_in(data_dir: PathBuf) -> Self {
        let mut child = Command::new(env!("CARGO_BIN_EXE_folio-mcp"))
            .arg("--data-dir")
            .arg(&data_dir)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::null())
            .spawn()
            .expect("start folio-mcp");
        let stdin = child.stdin.take().unwrap();
        let stdout = BufReader::new(child.stdout.take().unwrap());
        let (sender, replies) = channel();
        std::thread::spawn(move || {
            for line in stdout.lines().map_while(Result::ok) {
                if sender.send(line).is_err() {
                    break;
                }
            }
        });
        Self { child, stdin, replies, next_id: 1, data_dir }
    }

    pub fn started() -> Self {
        Self::start().greeted()
    }

    pub fn second_agent(&self) -> Self {
        Self::start_in(self.data_dir.clone()).greeted()
    }

    fn greeted(mut self) -> Self {
        let folio = &mut self;
        folio.request("initialize", json!({"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "test", "version": "1"}}));
        folio.send_raw(r#"{"jsonrpc":"2.0","method":"notifications/initialized"}"#);
        self
    }

    pub fn send_raw(&mut self, line: &str) {
        self.stdin.write_all(line.as_bytes()).unwrap();
        self.stdin.write_all(b"\n").unwrap();
        self.stdin.flush().unwrap();
    }

    pub fn read(&mut self) -> Value {
        let line = self
            .replies
            .recv_timeout(Duration::from_secs(20))
            .expect("server did not reply");
        serde_json::from_str(&line).expect("reply is JSON")
    }

    pub fn request(&mut self, method: &str, params: Value) -> Value {
        let id = self.next_id;
        self.next_id += 1;
        let message = json!({"jsonrpc": "2.0", "id": id, "method": method, "params": params});
        self.send_raw(&message.to_string());
        let reply = self.read();
        assert_eq!(reply["id"], json!(id));
        reply
    }

    pub fn call(&mut self, tool: &str, arguments: Value) -> (String, bool) {
        let reply = self.request("tools/call", json!({"name": tool, "arguments": arguments}));
        let result = &reply["result"];
        let text = result["content"][0]["text"].as_str().expect("text content");
        (text.to_string(), result["isError"].as_bool().unwrap_or(false))
    }

    pub fn ok(&mut self, tool: &str, arguments: Value) -> String {
        let (text, is_error) = self.call(tool, arguments);
        assert!(!is_error, "{tool} failed: {text}");
        text
    }

    pub fn refused(&mut self, tool: &str, arguments: Value) -> String {
        let (text, is_error) = self.call(tool, arguments);
        assert!(is_error, "{tool} should fail but said: {text}");
        text
    }

    pub fn home_space(&mut self) -> i64 {
        first_number(&self.ok("list_spaces", json!({})))
    }

    pub fn store(&self) -> folio_store::Store {
        let path = self.data_dir.join("folio.db");
        folio_store::Store::open_waiting(&path, Duration::from_secs(5)).unwrap()
    }
}

impl Drop for Folio {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
        let _ = std::fs::remove_dir_all(&self.data_dir);
    }
}

pub fn first_number(text: &str) -> i64 {
    let digits: String = text
        .chars()
        .skip_while(|c| !c.is_ascii_digit())
        .take_while(|c| c.is_ascii_digit())
        .collect();
    digits.parse().unwrap_or_else(|_| panic!("no number in: {text}"))
}
