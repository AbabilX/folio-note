//! Sharing a page borrows a token for one request.
mod support;

use folio_account::{Account, AccountState, Config, ServerError};
use std::path::Path;
use std::sync::Mutex;
use support::{FakeServer, data_dir};

const FAR: u64 = 99_999_999_999;

fn signed_in(server: &str, dir: &Path, expires_at: u64) -> Account {
    let saved = serde_json::json!({"server": server, "access_token": "access-1", "refresh_token": "refresh-1", "expires_at": expires_at, "name": "Nila", "username": "nila", "picture_url": "", "ended": false});
    std::fs::write(dir.join("account.key"), saved.to_string()).unwrap();
    Account::new(Config::new(server, server, "ababilx-folio"), dir, "0.1.0")
}

#[test]
fn a_refused_token_is_swapped_once_and_the_request_made_again() {
    let (server, dir) = (FakeServer::start(), data_dir("borrow"));
    let account = signed_in(&server.address, &dir, FAR);
    let used = Mutex::new(Vec::new());
    let answer = account.with_token(|token| {
        used.lock().unwrap().push(token.to_string());
        if token == "access-1" { Err(ServerError::BadToken) } else { Ok("done") }
    });
    assert_eq!(answer, Ok("done"));
    assert_eq!(*used.lock().unwrap(), ["access-1", "access-1+"]);
    assert!(std::fs::read_to_string(dir.join("account.key")).unwrap().contains("refresh-1+"));
}

#[test]
fn an_ended_sign_in_is_remembered_and_never_asks_again() {
    let (server, dir) = (FakeServer::start(), data_dir("borrow-ended"));
    server.change(|script| script.refresh_answer = Some((400, r#"{"error":"invalid_grant"}"#.into())));
    let account = signed_in(&server.address, &dir, 1);
    assert_eq!(account.with_token(|_| Ok(())), Err(ServerError::Ended));
    assert_eq!(account.status().state, AccountState::Ended);
    let asked = server.seen().len();
    assert_eq!(account.with_token(|_| Ok(())), Err(ServerError::Ended));
    assert_eq!(server.seen().len(), asked);
}

#[test]
fn signed_out_there_is_no_token() {
    let (server, dir) = (FakeServer::start(), data_dir("borrow-none"));
    let account = Account::new(Config::new(&server.address, &server.address, "id"), &dir, "0.1.0");
    assert_eq!(account.with_token(|_| Ok(())), Err(ServerError::Ended));
    assert!(server.seen().is_empty());
}
