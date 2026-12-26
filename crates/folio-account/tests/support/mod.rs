//! A stand-in for the AbabilX server, on this computer only.
#![allow(dead_code)]
use serde_json::json;
use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::PathBuf;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Duration;

pub const PNG: &[u8] = b"\x89PNG\r\n\x1a\nthe rest of a picture";

/// What the stand-in answers, changed by the tests as they go.
pub struct Script {
    pub access: String,
    pub refresh: String,
    pub refresh_answer: Option<(u16, String)>,
    pub me_answer: Option<(u16, String)>,
    pub exchange_answer: Option<(u16, String)>,
    pub sign_out_status: u16,
    /// How long the server says nothing to `/me`.
    pub silent: Duration,
    pub picture: Vec<u8>,
    pub picture_path: String,
    pub name: String,
    pub seen: Vec<String>,
}

pub struct FakeServer {
    pub address: String,
    pub script: Arc<Mutex<Script>>,
}

impl FakeServer {
    pub fn start() -> Self {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let address = format!("http://{}", listener.local_addr().unwrap());
        let script = Arc::new(Mutex::new(Script {
            access: "access-1".into(),
            refresh: "refresh-1".into(),
            refresh_answer: None,
            me_answer: None,
            exchange_answer: None,
            sign_out_status: 200,
            silent: Duration::ZERO,
            picture: PNG.to_vec(),
            picture_path: "/face.png".into(),
            name: "নীলা Rahman".into(),
            seen: Vec::new(),
        }));
        let (for_thread, base) = (script.clone(), address.clone());
        std::thread::spawn(move || {
            for stream in listener.incoming().flatten() {
                answer(stream, &for_thread, &base);
            }
        });
        Self { address, script }
    }

    pub fn change(&self, edit: impl FnOnce(&mut Script)) {
        edit(&mut self.script.lock().unwrap());
    }

    pub fn seen(&self) -> Vec<String> {
        self.script.lock().unwrap().seen.clone()
    }
}

fn answer(mut stream: TcpStream, script: &Mutex<Script>, base: &str) {
    let mut reader = BufReader::new(stream.try_clone().unwrap());
    let mut first = String::new();
    reader.read_line(&mut first).unwrap();
    let (mut length, mut token) = (0, String::new());
    loop {
        let mut line = String::new();
        reader.read_line(&mut line).unwrap();
        let line = line.trim();
        if line.is_empty() {
            break;
        }
        if let Some(value) = line.to_lowercase().strip_prefix("content-length:") {
            length = value.trim().parse().unwrap();
        }
        if line.to_lowercase().starts_with("authorization:") {
            token = line.split_once("Bearer ").map(|(_, token)| token.to_string()).unwrap_or_default();
        }
    }
    let mut body = vec![0; length];
    reader.read_exact(&mut body).unwrap();
    let body = String::from_utf8(body).unwrap();
    let path = first.split(' ').nth(1).unwrap().to_string();
    let silent = script.lock().unwrap().silent;
    if path == "/folio/v1/me" {
        std::thread::sleep(silent);
    }
    let mut script = script.lock().unwrap();
    script.seen.push(format!("{} {path} token={token} {body}", first.split(' ').next().unwrap()));

    let tokens = |script: &Script| json!({"access_token": script.access, "refresh_token": script.refresh, "token_type": "Bearer", "expires_in": 3600, "scope": "folio"}).to_string();
    let (status, kind, bytes) = match path.as_str() {
        "/auth/oauth/token" if body.contains("grant_type=authorization_code") => {
            let (status, text) = script.exchange_answer.clone().unwrap_or_else(|| (200, tokens(&script)));
            (status, "application/json", text.into_bytes())
        }
        "/auth/oauth/token" => {
            let (status, text) = script.refresh_answer.clone().unwrap_or_else(|| {
                script.access = format!("{}+", script.access);
                script.refresh = format!("{}+", script.refresh);
                (200, tokens(&script))
            });
            (status, "application/json", text.into_bytes())
        }
        "/folio/v1/me" => {
            let fine = json!({"success": true, "data": {"id": "u-1", "name": script.name, "username": "nila", "avatar_url": if script.picture_path.is_empty() { String::new() } else if script.picture_path.starts_with('/') { format!("{base}{}", script.picture_path) } else { script.picture_path.clone() }}});
            let refused = (401, json!({"success": false, "error": "invalid_token"}).to_string());
            let answer = if token == script.access { (200, fine.to_string()) } else { refused };
            let (status, text) = script.me_answer.clone().unwrap_or(answer);
            (status, "application/json", text.into_bytes())
        }
        "/folio/v1/sign-out" => (if token == script.access { script.sign_out_status } else { 401 }, "application/json", b"{\"success\":true,\"data\":{}}".to_vec()),
        _ if path == script.picture_path => (200, "image/png", script.picture.clone()),
        _ => (404, "text/plain", Vec::new()),
    };
    let _ = write!(stream, "HTTP/1.1 {status} X\r\nContent-Type: {kind}\r\nContent-Length: {}\r\nConnection: close\r\n\r\n", bytes.len());
    let _ = stream.write_all(&bytes);
}

/// A data folder of a test's own.
pub fn data_dir(name: &str) -> PathBuf {
    static NEXT: AtomicUsize = AtomicUsize::new(0);
    let dir = std::env::temp_dir().join(format!("folio-account-{name}-{}-{}", std::process::id(), NEXT.fetch_add(1, Ordering::SeqCst)));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    dir
}

/// The browser comes back to Folio Note with this query. Returns the page.
pub fn browser_returns(redirect_uri: &str, query: &str) -> String {
    let url = url::Url::parse(redirect_uri).unwrap();
    raw_request(url.port().unwrap(), &format!("GET {}?{query} HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n", url.path()))
}

pub fn raw_request(port: u16, text: &str) -> String {
    let mut stream = TcpStream::connect(("127.0.0.1", port)).unwrap();
    stream.write_all(text.as_bytes()).unwrap();
    let mut page = String::new();
    let _ = stream.read_to_string(&mut page);
    page
}

pub fn query_value(url: &str, key: &str) -> String {
    let url = url::Url::parse(url).unwrap();
    url.query_pairs().find(|(name, _)| name == key).map(|(_, value)| value.into_owned()).unwrap_or_default()
}
