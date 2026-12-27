//! A stand-in for OpenAI that knows many people and watches for anything it
//! must never get: a foreign token, a used refresh token, someone else's words.
use crate::checks::{foreign_mark, mark};
use crate::signing;
use crate::wire::{Request, form_value, read_request, send_json};
use folio_agent_chatgpt::Addresses;
use serde_json::json;
use std::collections::{HashMap, HashSet};
use std::net::{TcpListener, TcpStream};
use std::sync::{Arc, Mutex, MutexGuard};
use std::time::{SystemTime, UNIX_EPOCH};

pub const ISSUER: &str = "https://auth.openai.com";

pub struct Grant {
    pub user: usize,
    pub client_id: String,
    pub nonce: String,
    pub challenge: String,
    pub redirect_uri: String,
    pub allowed: bool,
}

#[derive(Default)]
pub struct Person {
    pub round: usize,
    pub access: String,
    pub refresh: String,
    pub signed_out: HashSet<String>,
    pub revoked: bool,
    pub renewals: usize,
}

#[derive(Default)]
pub struct Book {
    pub grants: HashMap<String, Grant>,
    pub people: HashMap<usize, Person>,
    pub busy: HashSet<String>,
    pub problems: Vec<String>,
    pub turns: usize,
    pub next_code: usize,
}

#[derive(Clone)]
pub struct FakeOpenAi {
    pub address: String,
    book: Arc<Mutex<Book>>,
}

pub fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_secs()
}

pub fn owner(token: &str) -> usize {
    token.split('-').nth(1).and_then(|number| number.parse().ok()).unwrap_or(usize::MAX)
}

impl FakeOpenAi {
    pub fn start() -> Self {
        let listener = TcpListener::bind("127.0.0.1:0").expect("a port");
        let server = Self { address: format!("http://{}", listener.local_addr().unwrap()), book: Arc::default() };
        let worker = server.clone();
        std::thread::spawn(move || {
            for stream in listener.incoming().flatten() {
                let worker = worker.clone();
                std::thread::spawn(move || worker.answer(stream));
            }
        });
        server
    }

    pub fn addresses(&self) -> Addresses {
        let at = |path: &str| format!("{}{path}", self.address);
        Addresses { issuer: ISSUER.into(), authorize: at("/authorize"), token: at("/token"), revoke: at("/revoke"), keys: at("/keys"), api: at("/v1") }
    }

    pub fn book(&self) -> MutexGuard<'_, Book> {
        self.book.lock().unwrap()
    }

    pub fn problem(&self, text: String) {
        self.book().problems.push(text);
    }

    pub fn problems(&self) -> Vec<String> {
        self.book().problems.clone()
    }

    pub fn turns(&self) -> usize {
        self.book().turns
    }

    pub fn renewals(&self, user: usize) -> usize {
        self.book().people.get(&user).map_or(0, |person| person.renewals)
    }

    /// The access token stops working before its time.
    pub fn expire(&self, user: usize) {
        self.book().people.entry(user).or_default().access.clear();
    }

    /// The person disconnected Folio Note in the ChatGPT settings.
    pub fn disconnect(&self, user: usize) {
        let mut book = self.book();
        let person = book.people.entry(user).or_default();
        person.access.clear();
        person.revoked = true;
    }

    /// The person signs in on OpenAI's page. Gives the fields for the way back.
    pub fn authorize(&self, user: usize, url: &str, allowed: bool) -> (String, String) {
        let field = |key: &str| form_value(url.split_once('?').map_or("", |(_, query)| query), key);
        let mut book = self.book();
        book.next_code += 1;
        let code = format!("code-{user}-{}", book.next_code);
        let asked = field("client_id");
        let client_id = if asked == "dynamic_agent_client" { format!("oaiapp_{user}") } else { asked };
        if client_id != format!("oaiapp_{user}") {
            book.problems.push(format!("user {user} came with the registration {client_id}"));
        }
        let grant = Grant { user, client_id: client_id.clone(), nonce: field("nonce"), challenge: field("code_challenge"), redirect_uri: field("redirect_uri"), allowed };
        book.grants.insert(code.clone(), grant);
        (field("redirect_uri"), format!("code={code}&client_id={client_id}&state={}", field("state")))
    }

    fn answer(&self, mut stream: TcpStream) {
        let Some(request) = read_request(&stream) else { return };
        let (status, body) = match request.path.as_str() {
            "/keys" => (200, signing::keys().to_string()),
            "/revoke" => self.revoke(&request.body),
            "/token" if form_value(&request.body, "grant_type") == "authorization_code" => self.exchange(&request.body),
            "/token" => self.refresh(&request.body),
            _ => match self.who(&request) {
                None => (401, r#"{"detail":"not accepted"}"#.to_string()),
                Some(user) if request.path == "/v1/responses" => {
                    self.book().turns += 1;
                    return self.reply(user, &request.body, &mut stream);
                }
                Some(user) => (200, json!({ "models": [{ "slug": "sol", "display_name": format!("Sol {}", mark(user)), "visibility": "list", "supported_reasoning_levels": [{ "effort": "low" }, { "effort": "high" }, { "effort": "xhigh" }] }] }).to_string()),
            },
        };
        send_json(&mut stream, status, &body);
    }

    fn who(&self, request: &Request) -> Option<usize> {
        let user = owner(&request.token);
        let mut book = self.book();
        if let Some(other) = foreign_mark(&request.body, user) {
            book.problems.push(format!("user {user} sent words of someone else: {other}"));
        }
        let person = book.people.entry(user).or_default();
        if person.signed_out.contains(&request.token) {
            book.problems.push(format!("user {user} used a token after signing out"));
            return None;
        }
        (!person.access.is_empty() && person.access == request.token).then_some(user)
    }
}
