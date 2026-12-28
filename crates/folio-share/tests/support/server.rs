//! The API, the uploads and the files of shared pages, on this computer only.
use flate2::read::GzDecoder;
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::{Arc, Mutex};
use std::time::Duration;

pub const CODE: &str = "abcdefghjk";

#[derive(Clone, Debug)]
pub struct Seen {
    pub line: String,
    pub headers: HashMap<String, String>,
    pub body: Vec<u8>,
}

pub struct Script {
    pub access: String,
    pub seen: Vec<Seen>,
    /// The answer to requests that start with this text, instead of the usual one.
    pub refusals: Vec<(String, u16, String)>,
    /// Files the server says it has already, by hash.
    pub known: Vec<String>,
    pub files: HashMap<String, Vec<u8>>,
    pub expires_at: String,
    pub public: Value,
    pub content: Vec<u8>,
    /// How slowly an upload is read.
    pub slow: Duration,
    /// The next uploads that are dropped in the middle.
    pub drop_uploads: usize,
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
            seen: Vec::new(),
            refusals: Vec::new(),
            known: Vec::new(),
            files: HashMap::new(),
            expires_at: "2099-01-08T00:00:00Z".into(),
            public: json!({"title": "Trip", "owner": "Nila", "live": false, "version": 1}),
            content: Vec::new(),
            slow: Duration::ZERO,
            drop_uploads: 0,
        }));
        let (shared, base) = (script.clone(), address.clone());
        std::thread::spawn(move || {
            for stream in listener.incoming().flatten() {
                let (shared, base) = (shared.clone(), base.clone());
                std::thread::spawn(move || answer(stream, &shared, &base));
            }
        });
        Self { address, script }
    }

    pub fn change(&self, edit: impl FnOnce(&mut Script)) {
        edit(&mut self.script.lock().unwrap());
    }

    pub fn refuse(&self, start: &str, status: u16, word: &str) {
        let body = json!({"success": false, "error": word}).to_string();
        self.change(|script| script.refusals = vec![(start.into(), status, body)]);
    }

    pub fn seen(&self) -> Vec<Seen> {
        self.script.lock().unwrap().seen.clone()
    }

    pub fn lines(&self) -> Vec<String> {
        self.seen().into_iter().map(|seen| seen.line).collect()
    }

    /// The document that arrived last, unpacked.
    pub fn document(&self) -> Value {
        let seen = self.seen();
        let sent = seen.iter().rfind(|seen| seen.line.contains("/folio/v1/shares")).unwrap();
        serde_json::from_reader(GzDecoder::new(sent.body.as_slice())).unwrap()
    }
}

fn good(data: Value) -> (u16, Vec<u8>) {
    (200, json!({"success": true, "data": data}).to_string().into_bytes())
}

fn upload_places(script: &Script, body: &[u8], base: &str) -> (u16, Vec<u8>) {
    let asked: Value = serde_json::from_slice(body).unwrap();
    let files: Vec<Value> = asked["files"].as_array().unwrap().iter().map(|file| {
        let hash = file["sha256"].as_str().unwrap();
        let known = script.known.iter().any(|known| known == hash);
        json!({"id": format!("id-{}", &hash[..8]), "url": format!("{base}/docs/{}.bin", &hash[..8]), "upload_url": if known { Value::Null } else { json!(format!("{base}/put/{}", &hash[..8])) }, "headers": {"Content-Type": file["type"], "Content-Disposition": "inline; filename=\"a\""}})
    }).collect();
    good(json!({ "files": files }))
}

fn answer(stream: TcpStream, script: &Mutex<Script>, base: &str) {
    let mut reader = BufReader::new(stream.try_clone().unwrap());
    let mut line = String::new();
    if reader.read_line(&mut line).unwrap_or(0) == 0 {
        return;
    }
    let mut headers = HashMap::new();
    loop {
        let mut header = String::new();
        reader.read_line(&mut header).unwrap();
        let Some((name, value)) = header.trim().split_once(':') else { break };
        headers.insert(name.to_lowercase(), value.trim().to_string());
    }
    let line = line.rsplit_once(' ').unwrap().0.to_string();
    let length: usize = headers.get("content-length").map_or(0, |length| length.parse().unwrap());
    let mut body = Vec::new();
    let slow = script.lock().unwrap().slow;
    let is_upload = line.starts_with("PUT /put/");
    while body.len() < length {
        let mut part = vec![0; (length - body.len()).min(64 * 1024)];
        let Ok(read @ 1..) = reader.read(&mut part) else { break };
        body.extend(&part[..read]);
        if is_upload {
            std::thread::sleep(slow);
            let mut script = script.lock().unwrap();
            if script.drop_uploads > 0 {
                script.drop_uploads -= 1;
                script.seen.push(Seen { line, headers, body });
                return;
            }
        }
    }
    let mut script = script.lock().unwrap();
    script.seen.push(Seen { line: line.clone(), headers: headers.clone(), body: body.clone() });
    let (status, bytes) = usual(&mut script, &line, &headers, &body, base);
    write(stream, status, &bytes);
}

fn usual(script: &mut Script, line: &str, headers: &HashMap<String, String>, body: &[u8], base: &str) -> (u16, Vec<u8>) {
    if let Some((_, status, body)) = script.refusals.iter().find(|(start, _, _)| line.starts_with(start.as_str())) {
        return (*status, body.clone().into_bytes());
    }
    let signed = headers.get("authorization") == Some(&format!("Bearer {}", script.access));
    if line.contains("/folio/v1/") && !signed {
        return (401, b"{\"success\":false,\"error\":\"invalid_token\"}".to_vec());
    }
    let link = |version: i64| good(json!({"code": CODE, "version": version, "updated_at": "2098-12-31T00:00:00Z", "expires_at": script.expires_at}));
    match line.split_once(' ').unwrap() {
        ("POST", "/auth/oauth/token") => (200, json!({"access_token": script.access, "refresh_token": "refresh-2", "expires_in": 3600}).to_string().into_bytes()),
        ("POST", "/folio/v1/uploads") => upload_places(script, body, base),
        ("POST", path) if path.starts_with("/folio/v1/shares") => link(1),
        ("PUT" | "PATCH", path) if path.starts_with("/folio/v1/shares/") => link(2),
        ("DELETE", _) => good(json!({})),
        ("PUT", _) => (200, Vec::new()),
        ("GET", path) if path == format!("/docs/v1/public/{CODE}") => good(script.public.clone()),
        ("GET", path) if path == format!("/docs/v1/public/{CODE}/content") => (200, script.content.clone()),
        ("GET", path) => script.files.get(path).map_or((404, Vec::new()), |bytes| (200, bytes.clone())),
        _ => (404, b"{\"success\":false,\"error\":\"not_found\"}".to_vec()),
    }
}

fn write(mut stream: TcpStream, status: u16, bytes: &[u8]) {
    let _ = write!(stream, "HTTP/1.1 {status} X\r\nLocation: http://127.0.0.1:9/evil\r\nContent-Length: {}\r\nConnection: close\r\n\r\n", bytes.len());
    let _ = stream.write_all(bytes);
}

pub fn hash_of(bytes: &[u8]) -> String {
    Sha256::digest(bytes).iter().map(|byte| format!("{byte:02x}")).collect()
}
