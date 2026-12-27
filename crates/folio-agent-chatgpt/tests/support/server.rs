//! A stand-in for OpenAI, on this computer only. Its refresh token works once,
//! like the real one.
use super::signing;
use serde_json::{Value, json};
use std::collections::VecDeque;
use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::{Arc, Mutex};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

pub const ISSUER: &str = "https://auth.openai.com";
pub const PLAN: &str = "chatgpt.tokens.use.direct";
pub const ALL_SCOPES: &str = "openid profile email offline_access resource.invoke chatgpt.tokens.use.direct";
pub const MODELS: &str = r#"{"models":[{"slug":"sol","display_name":"GPT Sol","visibility":"list"},{"slug":"secret","display_name":"Hidden","visibility":"hide"},{"slug":"astra","display_name":"GPT Astra","visibility":"list"}]}"#;

pub enum Reply {
    Stream(Vec<Value>),
    Raw(String),
    Status(u16, String),
    Hang(Vec<Value>),
}

pub struct Script {
    pub round: u32,
    pub nonce: String,
    pub client_id: String,
    pub scope: String,
    /// Written over the normal claims of the ID token.
    pub claims: Value,
    /// Given instead of a signed ID token.
    pub id_token: Option<String>,
    pub expires_in: u64,
    pub exchange: Option<(u16, String)>,
    pub refresh: Option<(u16, String)>,
    /// How long a renewal takes.
    pub refresh_wait: Duration,
    pub revoke_status: u16,
    pub refuse_every_token: bool,
    pub models: (u16, String),
    pub replies: VecDeque<Reply>,
    pub seen: Vec<Seen>,
}

#[derive(Clone, Debug)]
pub struct Seen {
    pub path: String,
    pub auth: String,
    pub body: String,
}

pub struct FakeOpenAi {
    pub address: String,
    pub script: Arc<Mutex<Script>>,
}

pub fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_secs()
}

impl FakeOpenAi {
    pub fn start() -> Self {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let address = format!("http://{}", listener.local_addr().unwrap());
        let script = Arc::new(Mutex::new(Script {
            round: 1,
            nonce: String::new(),
            client_id: "oaiapp_1".into(),
            scope: ALL_SCOPES.into(),
            claims: json!({}),
            id_token: None,
            expires_in: 3600,
            exchange: None,
            refresh: None,
            refresh_wait: Duration::ZERO,
            revoke_status: 200,
            refuse_every_token: false,
            models: (200, MODELS.into()),
            replies: VecDeque::new(),
            seen: Vec::new(),
        }));
        let shared = script.clone();
        std::thread::spawn(move || {
            for stream in listener.incoming().flatten() {
                let script = shared.clone();
                std::thread::spawn(move || answer(stream, &script));
            }
        });
        Self { address, script }
    }

    pub fn change(&self, edit: impl FnOnce(&mut Script)) {
        edit(&mut self.script.lock().unwrap());
    }

    pub fn seen(&self, path: &str) -> Vec<Seen> {
        self.script.lock().unwrap().seen.iter().filter(|seen| seen.path == path).cloned().collect()
    }

    pub fn count(&self) -> usize {
        self.script.lock().unwrap().seen.len()
    }
}

fn tokens(script: &Script) -> Value {
    let mut claims = json!({ "iss": ISSUER, "aud": script.client_id, "sub": "user-1", "email": "nila@example.com", "nonce": script.nonce, "iat": now(), "exp": now() + 600 });
    for (key, value) in script.claims.as_object().unwrap() {
        claims[key] = value.clone();
    }
    json!({
        "access_token": format!("access-{}", script.round),
        "refresh_token": format!("refresh-{}", script.round),
        "id_token": script.id_token.clone().unwrap_or_else(|| signing::sign(&claims)),
        "token_type": "Bearer",
        "expires_in": script.expires_in,
        "scope": script.scope,
    })
}

fn refresh(script: &mut Script, body: &str) -> (u16, String) {
    if let Some(answer) = script.refresh.clone() {
        return answer;
    }
    if !body.contains(&format!("refresh_token=refresh-{}&", script.round)) {
        return (400, json!({ "error": "invalid_grant" }).to_string());
    }
    script.round += 1;
    (200, tokens(script).to_string())
}

fn answer(mut stream: TcpStream, script: &Mutex<Script>) {
    let Some((path, auth, body)) = read_request(&stream) else { return };
    if body.contains("grant_type=refresh_token") {
        let wait = script.lock().unwrap().refresh_wait;
        std::thread::sleep(wait);
    }
    let mut script = script.lock().unwrap();
    script.seen.push(Seen { path: path.clone(), auth: auth.clone(), body: body.clone() });
    let welcome = auth == format!("Bearer access-{}", script.round) && !script.refuse_every_token;
    let reply = match path.as_str() {
        "/token" if body.contains("grant_type=authorization_code") => {
            let (code, text) = script.exchange.clone().unwrap_or_else(|| (200, tokens(&script).to_string()));
            Reply::Status(code, text)
        }
        "/token" => {
            let (code, text) = refresh(&mut script, &body);
            Reply::Status(code, text)
        }
        "/revoke" => Reply::Status(script.revoke_status, String::new()),
        "/keys" => Reply::Status(200, signing::keys().to_string()),
        _ if !welcome => Reply::Status(401, r#"{"detail":"not accepted"}"#.into()),
        "/v1/models" => Reply::Status(script.models.0, script.models.1.clone()),
        "/v1/responses" => script.replies.pop_front().unwrap_or(Reply::Status(500, "no reply left".into())),
        _ => Reply::Status(404, String::new()),
    };
    drop(script);
    send(&mut stream, reply);
}

fn read_request(stream: &TcpStream) -> Option<(String, String, String)> {
    let mut reader = BufReader::new(stream.try_clone().ok()?);
    let mut first = String::new();
    reader.read_line(&mut first).ok()?;
    let (mut length, mut auth) = (0, String::new());
    loop {
        let mut line = String::new();
        reader.read_line(&mut line).ok()?;
        let line = line.trim_end();
        if line.is_empty() {
            break;
        }
        let (name, value) = line.split_once(':')?;
        match name.to_ascii_lowercase().as_str() {
            "content-length" => length = value.trim().parse().ok()?,
            "authorization" => auth = value.trim().to_string(),
            _ => {}
        }
    }
    let mut body = vec![0; length];
    reader.read_exact(&mut body).ok()?;
    Some((first.split(' ').nth(1)?.to_string(), auth, String::from_utf8(body).ok()?))
}

fn send(stream: &mut TcpStream, reply: Reply) {
    let events = |list: &[Value]| list.iter().map(|event| format!("event: {}\ndata: {event}\n\n", event["type"].as_str().unwrap())).collect::<String>();
    let (code, kind, body, wait) = match &reply {
        Reply::Status(code, body) => (*code, "application/json", body.clone(), 0),
        Reply::Raw(body) => (200, "text/event-stream", body.clone(), 0),
        Reply::Stream(list) => (200, "text/event-stream", events(list), 0),
        Reply::Hang(list) => (200, "text/event-stream", events(list), 8),
    };
    let _ = write!(stream, "HTTP/1.1 {code} X\r\nContent-Type: {kind}\r\nx-request-id: req_1\r\nConnection: close\r\n\r\n{body}");
    let _ = stream.flush();
    std::thread::sleep(Duration::from_secs(wait));
}
