#![allow(dead_code)]
pub mod replies;
pub mod server;
pub mod signing;

use folio_agent_chatgpt::{Addresses, ChatGpt, Problem, Status};
use server::{FakeOpenAi, ISSUER};
use std::io::{Read, Write};
use std::net::TcpStream;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::mpsc::channel;
use std::thread::JoinHandle;

pub type SignIn = JoinHandle<Result<Status, Problem>>;

pub fn data_dir() -> PathBuf {
    static NEXT: AtomicUsize = AtomicUsize::new(0);
    let dir = std::env::temp_dir().join(format!("folio-chatgpt-{}-{}", std::process::id(), NEXT.fetch_add(1, Ordering::SeqCst)));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    dir
}

pub fn addresses(server: &FakeOpenAi) -> Addresses {
    let at = |path: &str| format!("{}{path}", server.address);
    Addresses { issuer: ISSUER.into(), authorize: at("/authorize"), token: at("/token"), revoke: at("/revoke"), keys: at("/keys"), api: at("/v1") }
}

pub fn chatgpt(server: &FakeOpenAi, dir: &Path) -> Arc<ChatGpt> {
    Arc::new(ChatGpt::new(addresses(server), dir))
}

/// Starts a sign-in and gives the address the browser got.
pub fn start(chatgpt: &Arc<ChatGpt>, server: &FakeOpenAi, another: bool) -> (String, SignIn) {
    let (sent, opened) = channel();
    let chatgpt = chatgpt.clone();
    let waiting = std::thread::spawn(move || {
        chatgpt.sign_in(another, |url| {
            sent.send(url.to_string()).unwrap();
            Ok(())
        })
    });
    let url: String = opened.recv().unwrap();
    server.change(|script| script.nonce = query_value(&url, "nonce"));
    (url, waiting)
}

/// The browser comes back with these fields and the right state.
pub fn come_back(url: &str, fields: &str) -> String {
    browser_returns(&query_value(url, "redirect_uri"), &format!("{fields}&state={}", query_value(url, "state")))
}

pub fn sign_in(chatgpt: &Arc<ChatGpt>, server: &FakeOpenAi) -> Result<Status, Problem> {
    let (url, waiting) = start(chatgpt, server, false);
    come_back(&url, "code=c-1&client_id=oaiapp_1");
    waiting.join().unwrap()
}

pub fn browser_returns(redirect_uri: &str, query: &str) -> String {
    let url = url::Url::parse(redirect_uri).unwrap();
    let mut stream = TcpStream::connect(("127.0.0.1", url.port().unwrap())).unwrap();
    write!(stream, "GET {}?{query} HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n", url.path()).unwrap();
    let mut page = String::new();
    let _ = stream.read_to_string(&mut page);
    page
}

pub fn query_value(url: &str, key: &str) -> String {
    let url = url::Url::parse(url).unwrap();
    url.query_pairs().find(|(name, _)| name == key).map(|(_, value)| value.into_owned()).unwrap_or_default()
}

pub fn form_value(body: &str, key: &str) -> String {
    query_value(&format!("http://x/?{body}"), key)
}

pub fn saved_text(dir: &Path) -> String {
    std::fs::read_to_string(dir.join("chatgpt.json")).unwrap_or_default()
}
