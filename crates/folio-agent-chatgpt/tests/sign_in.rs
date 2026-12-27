mod support;

use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use folio_agent_chatgpt::{ChatGpt, Problem, SignInState};
use ring::digest::{SHA256, digest};
use serde_json::{Value, json};
use std::sync::Arc;
use support::server::{ALL_SCOPES, FakeOpenAi, PLAN};
use support::*;

fn fresh() -> (FakeOpenAi, std::path::PathBuf, Arc<ChatGpt>) {
    let (server, dir) = (FakeOpenAi::start(), data_dir());
    let chatgpt = chatgpt(&server, &dir);
    (server, dir, chatgpt)
}

#[test]
fn a_first_sign_in_registers_folio_note_and_saves_the_account() {
    let (server, dir, chatgpt) = fresh();
    assert_eq!(chatgpt.status().state, SignInState::SignedOut);
    let (url, waiting) = start(&chatgpt, &server, false);
    for (key, value) in [
        ("client_id", "dynamic_agent_client"),
        ("agent_name_hint", "Folio Note"),
        ("response_type", "code"),
        ("scope", ALL_SCOPES),
        ("resource", "https://api.openai.com/v1"),
        ("code_challenge_method", "S256"),
        ("id_token_hint", ""),
        ("login_hint", ""),
        ("prompt", ""),
    ] {
        assert_eq!(query_value(&url, key), value, "{key}");
    }
    let host = query_value(&url, "ext_agent_host_id");
    let uuid = host.strip_prefix("urn:uuid:").unwrap();
    assert_eq!((uuid.len(), &uuid[14..15]), (36, "4"), "{host}");
    let redirect = query_value(&url, "redirect_uri");
    assert!(redirect.starts_with("http://127.0.0.1:") && redirect.ends_with("/auth/callback"), "{redirect}");

    let page = come_back(&url, "code=c-1&client_id=oaiapp_1&iss=https%3A%2F%2Fauth.openai.com");
    assert!(page.contains("You are signed in"), "{page}");
    let status = waiting.join().unwrap().unwrap();
    assert_eq!((status.state, status.email.as_str(), status.show_welcome), (SignInState::SignedIn, "nila@example.com", true));

    let exchange = server.seen("/token")[0].body.clone();
    assert_eq!(form_value(&exchange, "client_id"), "oaiapp_1");
    assert_eq!(form_value(&exchange, "redirect_uri"), redirect);
    assert_eq!(form_value(&exchange, "resource"), "https://api.openai.com/v1");
    let challenge = URL_SAFE_NO_PAD.encode(digest(&SHA256, form_value(&exchange, "code_verifier").as_bytes()));
    assert_eq!(challenge, query_value(&url, "code_challenge"));

    let again = support::chatgpt(&server, &dir);
    assert_eq!(again.status().state, SignInState::SignedIn);
    again.welcome_seen().unwrap();
    assert!(!again.status().show_welcome);
    let shown = serde_json::to_string(&again.status()).unwrap();
    assert!(!shown.contains("access-") && !shown.contains("refresh-") && !shown.contains("eyJ"), "{shown}");
}

#[test]
fn signing_in_again_uses_the_same_registration_and_host() {
    let (server, dir, chatgpt) = fresh();
    sign_in(&chatgpt, &server).unwrap();
    let host = serde_json::from_str::<Value>(&saved_text(&dir)).unwrap()["host_id"].clone();
    let (url, waiting) = start(&chatgpt, &server, false);
    assert_eq!(query_value(&url, "client_id"), "oaiapp_1");
    assert_eq!(query_value(&url, "agent_name_hint"), "");
    assert_eq!(query_value(&url, "login_hint"), "nila@example.com");
    assert!(query_value(&url, "id_token_hint").starts_with("eyJ"));
    assert_eq!(json!(query_value(&url, "ext_agent_host_id")), host);
    come_back(&url, "code=c-2");
    waiting.join().unwrap().unwrap();
    assert_eq!(form_value(&server.seen("/token")[1].body, "client_id"), "oaiapp_1");
}

#[test]
fn another_account_never_replaces_the_saved_one() {
    let (server, dir, chatgpt) = fresh();
    sign_in(&chatgpt, &server).unwrap();
    let before = saved_text(&dir);
    server.change(|script| script.claims = json!({ "sub": "user-2" }));
    assert_eq!(sign_in(&chatgpt, &server).unwrap_err(), Problem::WrongAccount);
    assert_eq!(saved_text(&dir), before);
    assert_eq!(server.seen("/revoke").len(), 1, "the unwanted session is ended");
}

#[test]
fn a_different_account_can_be_chosen_on_purpose() {
    let (server, _, chatgpt) = fresh();
    sign_in(&chatgpt, &server).unwrap();
    chatgpt.sign_out();
    server.change(|script| (script.client_id, script.claims) = ("oaiapp_2".into(), json!({ "sub": "user-2", "email": "two@example.com" })));
    let (url, waiting) = start(&chatgpt, &server, true);
    assert_eq!(query_value(&url, "client_id"), "dynamic_agent_client");
    assert_eq!(query_value(&url, "login_hint"), "");
    come_back(&url, "code=c&client_id=oaiapp_2");
    assert_eq!(waiting.join().unwrap().unwrap().email, "two@example.com");
}

#[test]
fn every_id_token_that_is_not_right_is_refused() {
    let wrong: Vec<(&str, Value)> = vec![
        ("nonce", json!("other")),
        ("nonce", Value::Null),
        ("iss", json!("https://auth.openai.com.evil.example")),
        ("aud", json!("oaiapp_other")),
        ("aud", json!(["oaiapp_1", "oaiapp_other"])),
        ("exp", json!(1_000)),
        ("exp", Value::Null),
        ("sub", json!("")),
        ("iat", Value::Null),
    ];
    for (claim, value) in wrong {
        let (server, dir, chatgpt) = fresh();
        server.change(|script| script.claims = json!({ claim: value }));
        assert_eq!(sign_in(&chatgpt, &server).unwrap_err(), Problem::NotTrusted, "{claim} {value}");
        assert!(!saved_text(&dir).contains("access-1"));
    }
}

/// Signs in with a token made from the claims this sign-in expects.
fn sign_in_with(make: impl Fn(&Value) -> String) -> Result<folio_agent_chatgpt::Status, Problem> {
    let (server, _, chatgpt) = fresh();
    let (url, waiting) = start(&chatgpt, &server, false);
    let claims = json!({ "iss": support::server::ISSUER, "aud": "oaiapp_1", "sub": "user-1", "nonce": query_value(&url, "nonce"), "iat": 1, "exp": 9_999_999_999u64 });
    server.change(|script| script.id_token = Some(make(&claims)));
    come_back(&url, "code=c-1&client_id=oaiapp_1");
    waiting.join().unwrap()
}

#[test]
fn a_token_that_openai_did_not_sign_is_refused() {
    assert!(sign_in_with(signing::sign).is_ok(), "the same claims with the right signature are fine");
    let cut = |claims: &Value| signing::sign(claims).rsplit_once('.').unwrap().0.to_string();
    let forged: Vec<Box<dyn Fn(&Value) -> String>> = vec![
        Box::new(|claims| signing::sign_with(json!({ "alg": "none", "kid": "test-key" }), claims)),
        Box::new(|claims| signing::sign_with(json!({ "alg": "HS256", "kid": "test-key" }), claims)),
        Box::new(|claims| signing::sign_with(json!({ "alg": "RS256", "kid": "another" }), claims)),
        Box::new(|claims| signing::sign_with(json!({ "alg": "RS256" }), claims)),
        Box::new(move |claims| format!("{}.", cut(claims))),
        Box::new(move |claims| format!("{}.{}", cut(claims), URL_SAFE_NO_PAD.encode([7u8; 256]))),
        Box::new(|claims| {
            let signed_for_someone_else = signing::sign(&json!({ "sub": "user-9" }));
            let header = signed_for_someone_else.split('.').next().unwrap();
            let signature = signed_for_someone_else.rsplit('.').next().unwrap();
            format!("{header}.{}.{signature}", URL_SAFE_NO_PAD.encode(claims.to_string()))
        }),
        Box::new(|_| "a.b".into()),
        Box::new(|_| String::new()),
    ];
    for (number, make) in forged.iter().enumerate() {
        assert_eq!(sign_in_with(make).unwrap_err(), Problem::NotTrusted, "forgery {number}");
    }
}

#[test]
fn a_forged_way_back_changes_nothing_and_the_real_one_still_works() {
    let (server, _, chatgpt) = fresh();
    let (url, waiting) = start(&chatgpt, &server, false);
    let redirect = query_value(&url, "redirect_uri");
    for forged in ["code=evil&client_id=oaiapp_1", "code=evil&client_id=oaiapp_1&state=guess", "error=access_denied&state=guess"] {
        assert!(browser_returns(&redirect, forged).starts_with("HTTP/1.1 400"));
    }
    assert!(server.seen("/token").is_empty());
    come_back(&url, "code=c-1&client_id=oaiapp_1");
    waiting.join().unwrap().unwrap();
    assert!(std::net::TcpStream::connect(("127.0.0.1", url::Url::parse(&redirect).unwrap().port().unwrap())).is_err(), "the way back is closed after one use");
}

#[test]
fn a_swapped_or_missing_client_id_or_issuer_is_refused() {
    for fields in ["code=c", "code=c&client_id=dynamic_agent_client", "code=c&client_id=a&client_id=b", "code=c&client_id=oaiapp_1&iss=https%3A%2F%2Fevil.example", "code=c&client_id=%0d%0a"] {
        let (server, _, chatgpt) = fresh();
        let (url, waiting) = start(&chatgpt, &server, false);
        come_back(&url, fields);
        assert_eq!(waiting.join().unwrap().unwrap_err(), Problem::Refused, "{fields}");
        assert!(server.seen("/token").is_empty(), "{fields}");
    }
    let (server, _, chatgpt) = fresh();
    sign_in(&chatgpt, &server).unwrap();
    let (url, waiting) = start(&chatgpt, &server, false);
    come_back(&url, "code=c&client_id=oaiapp_evil");
    assert_eq!(waiting.join().unwrap().unwrap_err(), Problem::Refused);
}

#[test]
fn without_plan_use_nothing_is_signed_in_and_the_next_try_asks_again() {
    let (server, dir, chatgpt) = fresh();
    server.change(|script| script.scope = ALL_SCOPES.replace(PLAN, ""));
    assert_eq!(sign_in(&chatgpt, &server).unwrap_err(), Problem::Declined);
    assert_eq!(chatgpt.status().state, SignInState::SignedOut);
    assert!(!saved_text(&dir).contains("access-1"));
    let (url, waiting) = start(&chatgpt, &server, false);
    assert_eq!(query_value(&url, "client_id"), "oaiapp_1");
    assert_eq!(query_value(&url, "prompt"), "consent");
    assert!(query_value(&url, "scope").contains(PLAN));
    come_back(&url, "error=access_denied");
    assert_eq!(waiting.join().unwrap().unwrap_err(), Problem::Declined);
}

#[test]
fn a_sign_in_can_be_cancelled_and_a_missing_browser_tells_no_secret() {
    let (server, dir, chatgpt) = fresh();
    let (_, waiting) = start(&chatgpt, &server, false);
    assert!(chatgpt.open_again(|_| Ok(())));
    chatgpt.cancel();
    assert_eq!(waiting.join().unwrap().unwrap_err(), Problem::Cancelled);
    assert!(!chatgpt.open_again(|_| Ok(())));
    assert_eq!(chatgpt.sign_in(false, |url| Err(url.to_string())).unwrap_err(), Problem::NoBrowser);
    assert!(!saved_text(&dir).contains("access-1"));
}

#[test]
fn signing_out_ends_the_session_and_keeps_only_the_registration() {
    let (server, dir, chatgpt) = fresh();
    sign_in(&chatgpt, &server).unwrap();
    assert!(chatgpt.sign_out().reached_server);
    let told = server.seen("/revoke")[0].body.clone();
    assert_eq!(form_value(&told, "token"), "refresh-1");
    assert_eq!(form_value(&told, "token_type_hint"), "refresh_token");
    assert_eq!(form_value(&told, "client_id"), "oaiapp_1");
    let saved = saved_text(&dir);
    assert!(!saved.contains("access-1") && !saved.contains("refresh-1") && !saved.contains("eyJ"), "{saved}");
    let status = chatgpt.status();
    assert_eq!((status.state, status.email.as_str()), (SignInState::SignedOut, "nila@example.com"));
    let (url, _waiting) = start(&chatgpt, &server, false);
    assert_eq!((query_value(&url, "client_id").as_str(), query_value(&url, "id_token_hint").as_str()), ("oaiapp_1", ""));
    chatgpt.cancel();
}

#[test]
fn signing_out_works_here_even_when_openai_cannot_be_told() {
    let (server, dir, chatgpt) = fresh();
    sign_in(&chatgpt, &server).unwrap();
    server.change(|script| script.revoke_status = 503);
    assert!(!chatgpt.sign_out().reached_server);
    assert!(server.seen("/revoke").len() > 1);
    assert!(!saved_text(&dir).contains("refresh-1"));
}

#[test]
fn an_oversized_answer_or_a_redirect_is_not_taken() {
    let (server, _, chatgpt) = fresh();
    server.change(|script| script.exchange = Some((302, "{}".into())));
    assert_eq!(sign_in(&chatgpt, &server).unwrap_err(), Problem::Unreachable);
    server.change(|script| script.exchange = Some((200, format!("{{\"access_token\":\"{}\"}}", "a".repeat(3_000_000)))));
    assert_eq!(sign_in(&chatgpt, &server).unwrap_err(), Problem::Unreachable);
}
