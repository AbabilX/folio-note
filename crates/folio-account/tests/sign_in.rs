mod support;

use base64::Engine;
use folio_account::{Account, AccountState, Config, Problem};
use sha2::{Digest, Sha256};
use std::sync::Arc;
use std::sync::mpsc::channel;
use support::{FakeServer, browser_returns, data_dir, query_value, raw_request};

fn account(server: &FakeServer, dir: &std::path::Path) -> Arc<Account> {
    let config = Config::new(&server.address, &server.address, "ababilx-folio").unwrap();
    Arc::new(Account::new(Some(config), dir, "0.1.0"))
}

/// Starts a sign-in on its own thread and gives the address the browser got.
fn start(account: &Arc<Account>) -> (String, std::thread::JoinHandle<Result<folio_account::AccountStatus, Problem>>) {
    let (sent, opened) = channel();
    let account = account.clone();
    let waiting = std::thread::spawn(move || {
        account.sign_in(|url| {
            sent.send(url.to_string()).unwrap();
            Ok(())
        })
    });
    (opened.recv().unwrap(), waiting)
}

fn sign_in(account: &Arc<Account>) {
    let (url, waiting) = start(account);
    browser_returns(&query_value(&url, "redirect_uri"), &format!("code=c-1&state={}", query_value(&url, "state")));
    waiting.join().unwrap().unwrap();
}

#[test]
fn signs_in_with_the_servers_own_request_and_stays_signed_in() {
    let (server, dir) = (FakeServer::start(), data_dir("full"));
    let account = account(&server, &dir);
    assert_eq!(account.status().state, AccountState::SignedOut);
    assert!(server.seen().is_empty(), "a signed-out Folio Note asked the server something");

    let (url, waiting) = start(&account);
    assert!(url.starts_with(&format!("{}/auth/oauth/authorize?", server.address)), "{url}");
    for (key, value) in [("response_type", "code"), ("client_id", "ababilx-folio"), ("scope", "folio"), ("code_challenge_method", "S256")] {
        assert_eq!(query_value(&url, key), value);
    }
    let redirect = query_value(&url, "redirect_uri");
    assert!(redirect.starts_with("http://127.0.0.1:") && redirect.ends_with("/oauth"), "{redirect}");
    let page = browser_returns(&redirect, &format!("code=c-1&state={}", query_value(&url, "state")));
    assert!(page.contains("You are signed in"), "{page}");
    assert!(page.contains("Cache-Control: no-store") && page.contains("default-src 'none'"));

    let status = waiting.join().unwrap().unwrap();
    assert_eq!((status.state, status.name.as_str(), status.username.as_str()), (AccountState::SignedIn, "নীলা Rahman", "nila"));
    assert!(status.picture.unwrap().starts_with("data:image/png;base64,"));

    let exchange = server.seen()[0].clone();
    let body = exchange.rsplit(' ').next().unwrap();
    let sent = |key: &str| query_value(&format!("http://x/?{body}"), key);
    assert_eq!((sent("code").as_str(), sent("redirect_uri")), ("c-1", redirect));
    let challenge = base64::engine::general_purpose::URL_SAFE_NO_PAD.encode(Sha256::digest(sent("code_verifier")));
    assert_eq!(challenge, query_value(&url, "code_challenge"));

    // A new start of the app: signed in at once, without asking anyone.
    let asked = server.seen().len();
    let again = self::account(&server, &dir).status();
    assert_eq!((again.state, again.name.as_str(), again.picture.is_some()), (AccountState::SignedIn, "নীলা Rahman", true));
    assert_eq!(server.seen().len(), asked);
}

#[test]
fn every_sign_in_has_secrets_and_a_way_back_of_its_own() {
    let (server, dir) = (FakeServer::start(), data_dir("fresh"));
    let account = account(&server, &dir);
    let (first, waiting) = start(&account);
    // A second try takes over from the first.
    let (second, second_waiting) = start(&account);
    assert_eq!(waiting.join().unwrap().unwrap_err(), Problem::Cancelled);
    for key in ["state", "code_challenge"] {
        assert_ne!(query_value(&first, key), query_value(&second, key));
        assert!(query_value(&second, key).len() >= 43);
    }
    account.cancel();
    assert_eq!(second_waiting.join().unwrap().unwrap_err(), Problem::Cancelled);
    assert!(server.seen().is_empty());
    assert_eq!(account.status().state, AccountState::SignedOut);
}

#[test]
fn a_forged_or_replayed_way_back_changes_nothing() {
    let (server, dir) = (FakeServer::start(), data_dir("forged"));
    let account = account(&server, &dir);
    let (url, waiting) = start(&account);
    let (redirect, state) = (query_value(&url, "redirect_uri"), query_value(&url, "state"));
    let port = url::Url::parse(&redirect).unwrap().port().unwrap();
    for query in ["", "code=evil", "code=evil&state=", "code=evil&state=wrong", "error=access_denied&state=wrong", &format!("state={state}"), &format!("code=&state={state}"), &format!("code=evil&state={state}&state=x"), &format!("code=evil&code=c-1&state={state}")] {
        assert!(browser_returns(&redirect, query).starts_with("HTTP/1.1 400"), "{query} was taken");
    }
    for (request, status) in [
        (format!("GET /?code=evil&state={state} HTTP/1.1\r\n\r\n"), "404"),
        (format!("GET /oauth/x?code=evil&state={state} HTTP/1.1\r\n\r\n"), "404"),
        (format!("POST /oauth?code=evil&state={state} HTTP/1.1\r\n\r\n"), "404"),
        ("nonsense\r\n\r\n".to_string(), "404"),
        (format!("GET /oauth?code={}&state={state} HTTP/1.1\r\n\r\n", "x".repeat(5000)), "400"),
    ] {
        assert!(raw_request(port, &request).starts_with(&format!("HTTP/1.1 {status}")), "{request}");
    }
    assert!(server.seen().is_empty(), "a forged code reached the server");

    // An idle connection, as browsers open in advance, holds nothing up.
    let _idle = std::net::TcpStream::connect(("127.0.0.1", port)).unwrap();
    browser_returns(&redirect, &format!("code=c-1&state={state}"));
    waiting.join().unwrap().unwrap();
    // The way back is closed again, so the same answer cannot be played twice.
    assert!(std::net::TcpStream::connect(("127.0.0.1", port)).is_err());
}

#[test]
fn a_sign_in_that_fails_leaves_nothing_behind() {
    let (server, dir) = (FakeServer::start(), data_dir("fails"));
    let account = account(&server, &dir);
    let finish = |query: &str| {
        let (url, waiting) = start(&account);
        let page = browser_returns(&query_value(&url, "redirect_uri"), &format!("{query}&state={}", query_value(&url, "state")));
        (page, waiting.join().unwrap().unwrap_err())
    };
    let (page, problem) = finish("error=access_denied");
    assert_eq!(problem, Problem::Cancelled);
    assert!(page.contains("cancelled"), "{page}");

    server.change(|script| script.exchange_answer = Some((400, r#"{"error":"invalid_grant"}"#.into())));
    let (page, problem) = finish("code=c-1");
    assert_eq!(problem, Problem::Refused);
    assert!(!page.contains("You are signed in"), "{page}");
    for (status, body) in [(503, "{}"), (200, "not json"), (200, "{}"), (302, "")] {
        server.change(|script| script.exchange_answer = Some((status, body.into())));
        assert_eq!(finish("code=c-1").1, Problem::Unreachable, "{status} {body}");
    }

    // The tokens came but the account did not: that sign-in is ended again.
    server.change(|script| {
        script.exchange_answer = None;
        script.me_answer = Some((500, "{}".into()));
    });
    assert_eq!(finish("code=c-1").1, Problem::Unreachable);
    assert!(server.seen().last().unwrap().starts_with("POST /folio/v1/sign-out token=access-1"));
    assert_eq!(account.status().state, AccountState::SignedOut);
    assert_eq!(std::fs::read_dir(&dir).unwrap().count(), 0);

    let refused = account.sign_in(|_| Err("no browser".into()));
    assert_eq!(refused.unwrap_err(), Problem::NoBrowser);
    let without = Account::new(None, &dir, "0.1.0");
    assert!(!without.status().available);
    assert_eq!(without.sign_in(|_| panic!("a build without addresses opened a browser")).unwrap_err(), Problem::Unavailable);
}

#[test]
fn opens_the_same_page_again() {
    let (server, dir) = (FakeServer::start(), data_dir("again"));
    let account = account(&server, &dir);
    assert!(!account.open_again(|_| panic!("nothing is waiting")));
    let (url, waiting) = start(&account);
    let mut opened = String::new();
    let seen = std::cell::RefCell::new(&mut opened);
    assert!(account.open_again(|url| {
        **seen.borrow_mut() = url.to_string();
        Ok(())
    }));
    assert_eq!(opened, url);
    account.cancel();
    let _ = waiting.join();
}

#[test]
fn signing_out_ends_it_here_even_without_the_server() {
    let (server, dir) = (FakeServer::start(), data_dir("out"));
    let account = account(&server, &dir);
    sign_in(&account);
    assert!(account.sign_out().reached_server);
    assert!(server.seen().last().unwrap().starts_with("POST /folio/v1/sign-out token=access-1"));
    assert_eq!(account.status().state, AccountState::SignedOut);
    assert_eq!(std::fs::read_dir(&dir).unwrap().count(), 0, "something of the account stayed");

    sign_in(&account);
    server.change(|script| script.sign_out_status = 503);
    assert!(!account.sign_out().reached_server);
    assert_eq!(std::fs::read_dir(&dir).unwrap().count(), 0);
}
