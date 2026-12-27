mod support;

use folio_agent_chatgpt::SignInState;
use serde_json::json;
use support::server::{FakeOpenAi, MODELS};
use support::*;

#[test]
fn models_are_the_ones_meant_for_a_list_in_the_servers_order() {
    let (server, dir) = (FakeOpenAi::start(), data_dir());
    let chatgpt = chatgpt(&server, &dir);
    assert!(chatgpt.models().unwrap_err().text.contains("Sign in"));
    assert_eq!(server.count(), 0, "signed out, nobody is asked");
    sign_in(&chatgpt, &server).unwrap();
    let models = chatgpt.models().unwrap();
    assert_eq!(models.iter().map(|model| (model.id.as_str(), model.name.as_str())).collect::<Vec<_>>(), [("sol", "GPT Sol"), ("astra", "GPT Astra")]);
    assert_eq!(server.seen("/v1/models")[0].auth, "Bearer access-1");
    assert_eq!(chatgpt.set_model("astra").unwrap().model, "astra");
    assert!(chatgpt.set_model("a b").is_err());
}

#[test]
fn an_old_token_is_renewed_and_saved_before_it_is_used() {
    let (server, dir) = (FakeOpenAi::start(), data_dir());
    let chatgpt = chatgpt(&server, &dir);
    server.change(|script| script.expires_in = 30);
    sign_in(&chatgpt, &server).unwrap();
    server.change(|script| script.expires_in = 3600);
    chatgpt.models().unwrap();
    let renewal = server.seen("/token")[1].body.clone();
    assert_eq!((form_value(&renewal, "client_id").as_str(), form_value(&renewal, "refresh_token").as_str()), ("oaiapp_1", "refresh-1"));
    assert_eq!(form_value(&renewal, "resource"), "https://api.openai.com/v1");
    assert_eq!(form_value(&renewal, "scope"), "");
    assert_eq!(server.seen("/v1/models")[0].auth, "Bearer access-2");
    assert!(saved_text(&dir).contains("refresh-2") && !saved_text(&dir).contains("refresh-1"));
}

#[test]
fn many_sessions_at_once_renew_only_once() {
    let (server, dir) = (FakeOpenAi::start(), data_dir());
    server.change(|script| script.expires_in = 30);
    sign_in(&chatgpt(&server, &dir), &server).unwrap();
    server.change(|script| script.expires_in = 3600);
    let sessions: Vec<_> = (0..12)
        .map(|_| {
            let chatgpt = chatgpt(&server, &dir);
            std::thread::spawn(move || chatgpt.models().map(|models| models.len()))
        })
        .collect();
    for session in sessions {
        assert_eq!(session.join().unwrap().unwrap(), 2);
    }
    assert_eq!(server.seen("/token").len(), 2, "one sign-in and one renewal");
}

#[test]
fn a_refused_token_is_renewed_once_and_never_in_a_loop() {
    let (server, dir) = (FakeOpenAi::start(), data_dir());
    let chatgpt = chatgpt(&server, &dir);
    sign_in(&chatgpt, &server).unwrap();
    server.change(|script| script.refuse_every_token = true);
    let error = chatgpt.models().unwrap_err();
    assert_eq!((server.seen("/token").len(), server.seen("/v1/models").len()), (2, 2));
    assert!(error.setup.is_some() && !error.retryable, "{error:?}");
}

#[test]
fn a_revoked_session_asks_to_sign_in_again_and_then_stays_quiet() {
    for answer in [json!({ "error": "invalid_grant" }), json!({ "error": { "code": "refresh_token_reused" } }), json!({ "error": "invalid_client" })] {
        let (server, dir) = (FakeOpenAi::start(), data_dir());
        let chatgpt = chatgpt(&server, &dir);
        sign_in(&chatgpt, &server).unwrap();
        server.change(|script| (script.refuse_every_token, script.refresh) = (true, Some((400, answer.to_string()))));
        let error = chatgpt.models().unwrap_err();
        assert!(error.text.contains("Sign in again"), "{error:?}");
        assert_eq!((chatgpt.status().state, chatgpt.status().email.as_str()), (SignInState::Ended, "nila@example.com"));
        assert!(!saved_text(&dir).contains("access-1") && !saved_text(&dir).contains("refresh-1"));
        let asked = server.count();
        assert!(chatgpt.models().is_err());
        assert_eq!(server.count(), asked, "an ended session asks nobody");
    }
}

#[test]
fn signing_out_during_a_renewal_leaves_no_session_behind() {
    let (server, dir) = (FakeOpenAi::start(), data_dir());
    let account = chatgpt(&server, &dir);
    server.change(|script| (script.expires_in, script.refresh_wait) = (30, std::time::Duration::from_millis(400)));
    sign_in(&account, &server).unwrap();
    let busy = account.clone();
    let asking = std::thread::spawn(move || busy.models());
    std::thread::sleep(std::time::Duration::from_millis(100));
    account.sign_out();
    assert!(asking.join().unwrap().is_err());
    assert_eq!(account.status().state, SignInState::SignedOut);
    assert!(!saved_text(&dir).contains("refresh-2"));
    let ended: Vec<String> = server.seen("/revoke").iter().map(|seen| form_value(&seen.body, "token")).collect();
    assert_eq!(ended, ["refresh-1", "refresh-2"]);
    assert!(server.seen("/v1/models").is_empty());
}

#[test]
fn trouble_on_the_way_never_signs_anyone_out() {
    let (server, dir) = (FakeOpenAi::start(), data_dir());
    let chatgpt = chatgpt(&server, &dir);
    server.change(|script| script.expires_in = 30);
    sign_in(&chatgpt, &server).unwrap();
    server.change(|script| script.refresh = Some((503, "busy".into())));
    assert!(chatgpt.models().unwrap_err().retryable);
    assert_eq!(chatgpt.status().state, SignInState::SignedIn);
    server.change(|script| script.refresh = None);
    assert_eq!(chatgpt.models().unwrap().len(), 2);
}

#[test]
fn a_damaged_model_list_is_a_plain_message() {
    let (server, dir) = (FakeOpenAi::start(), data_dir());
    let chatgpt = chatgpt(&server, &dir);
    sign_in(&chatgpt, &server).unwrap();
    for text in ["nonsense".to_string(), "{}".into(), " ".repeat(5_000_000) + MODELS] {
        server.change(|script| script.models = (200, text));
        assert!(chatgpt.models().unwrap_err().text.contains("could not read"));
    }
}

#[cfg(unix)]
#[test]
fn the_file_is_for_its_owner_only_and_a_link_is_never_followed() {
    use std::os::unix::fs::{PermissionsExt, symlink};
    let (server, dir) = (FakeOpenAi::start(), data_dir());
    let elsewhere = dir.join("elsewhere.txt");
    std::fs::write(&elsewhere, "keep me").unwrap();
    symlink(&elsewhere, dir.join("chatgpt.json")).unwrap();
    symlink(&elsewhere, dir.join("partial-chatgpt.json")).unwrap();
    let chatgpt = chatgpt(&server, &dir);
    sign_in(&chatgpt, &server).unwrap();
    assert_eq!(std::fs::read_to_string(&elsewhere).unwrap(), "keep me");
    let file = std::fs::symlink_metadata(dir.join("chatgpt.json")).unwrap();
    assert!(file.is_file());
    assert_eq!(file.permissions().mode() & 0o777, 0o600);
    std::fs::rename(dir.join("chatgpt.json"), &elsewhere).unwrap();
    symlink(&elsewhere, dir.join("chatgpt.json")).unwrap();
    assert_eq!(chatgpt.status().state, SignInState::SignedOut);
}
