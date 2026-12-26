mod support;

use folio_account::{Account, AccountState, Config};
use std::path::Path;
use std::sync::Arc;
use std::time::Duration;
use support::{FakeServer, data_dir};

const FILE: &str = "account.key";

fn account_at(server: &str, dir: &Path) -> Account {
    Account::new(Config::new(server, server, "ababilx-folio"), dir, "0.1.0")
}

/// A saved sign-in, as an earlier start of the app left it.
fn save(server: &str, dir: &Path, expires_at: u64) {
    let saved = serde_json::json!({"server": server, "access_token": "access-1", "refresh_token": "refresh-1", "expires_at": expires_at, "name": "Nila", "username": "nila", "picture_url": "", "ended": false});
    std::fs::write(dir.join(FILE), saved.to_string()).unwrap();
}

const FAR: u64 = 99_999_999_999;

#[test]
fn a_refresh_shows_the_new_name_and_picture() {
    let (server, dir) = (FakeServer::start(), data_dir("new-name"));
    save(&server.address, &dir, FAR);
    let account = account_at(&server.address, &dir);
    assert_eq!(account.status().name, "Nila");
    let status = account.refresh();
    assert_eq!((status.state, status.name.as_str(), status.picture.is_some()), (AccountState::SignedIn, "নীলা Rahman", true));
    let pictures = || server.seen().iter().filter(|line| line.contains("/face.png")).count();
    account.refresh();
    assert_eq!(pictures(), 1, "the same picture was fetched twice");
    assert!(server.seen().iter().filter(|line| line.contains("/face.png")).all(|line| line.contains("token= ")), "the picture request carried the token");
    server.change(|script| script.picture_path = String::new());
    assert_eq!(account.refresh().picture, None);
}

#[test]
fn old_tokens_are_swapped_and_the_new_ones_kept() {
    let (server, dir) = (FakeServer::start(), data_dir("swap"));
    save(&server.address, &dir, 1);
    let account = account_at(&server.address, &dir);
    assert_eq!(account.refresh().state, AccountState::SignedIn);
    assert!(server.seen()[0].contains("grant_type=refresh_token") && server.seen()[0].contains("refresh_token=refresh-1"));
    let saved = std::fs::read_to_string(dir.join(FILE)).unwrap();
    assert!(saved.contains("refresh-1+") && saved.contains("access-1+"));

    // The computer's clock is wrong: the server refuses the token, one swap helps.
    server.change(|script| script.access = "changed".into());
    assert_eq!(account.refresh().state, AccountState::SignedIn);
    assert!(std::fs::read_to_string(dir.join(FILE)).unwrap().contains("refresh-1++"));
}

#[test]
fn a_session_removed_elsewhere_asks_to_sign_in_again() {
    let (server, dir) = (FakeServer::start(), data_dir("removed"));
    save(&server.address, &dir, FAR);
    server.change(|script| {
        script.access = "gone".into();
        script.refresh_answer = Some((400, r#"{"error":"invalid_grant"}"#.into()));
    });
    let account = account_at(&server.address, &dir);
    let status = account.refresh();
    assert_eq!((status.state, status.name.as_str()), (AccountState::Ended, "Nila"));
    let saved = std::fs::read_to_string(dir.join(FILE)).unwrap();
    assert!(!saved.contains("access-1") && !saved.contains("refresh-1"), "dead tokens were kept");
    let asked = server.seen().len();
    assert_eq!(account_at(&server.address, &dir).refresh().state, AccountState::Ended);
    assert_eq!(server.seen().len(), asked, "an ended sign-in asked the server again");
    account.forget();
    assert_eq!(account.status().state, AccountState::SignedOut);
    assert_eq!(std::fs::read_dir(&dir).unwrap().count(), 0);
}

#[test]
fn signing_out_with_a_token_the_server_no_longer_takes() {
    let (server, dir) = (FakeServer::start(), data_dir("out-old"));
    // The clock is wrong: one swap, then the sign-out arrives.
    save(&server.address, &dir, FAR);
    server.change(|script| script.access = "changed".into());
    assert!(account_at(&server.address, &dir).sign_out().reached_server);
    assert!(server.seen().last().unwrap().starts_with("POST /folio/v1/sign-out token=changed+"));

    // It was removed in the device list: nothing is left to tell.
    save(&server.address, &dir, FAR);
    server.change(|script| script.refresh_answer = Some((400, r#"{"error":"invalid_grant"}"#.into())));
    assert!(account_at(&server.address, &dir).sign_out().reached_server);
    assert_eq!(std::fs::read_dir(&dir).unwrap().count(), 0);
}

#[test]
fn signing_out_here_does_not_wait_for_a_silent_server() {
    let (server, dir) = (FakeServer::start(), data_dir("silent"));
    save(&server.address, &dir, FAR);
    server.change(|script| script.silent = Duration::from_millis(1200));
    let account = Arc::new(account_at(&server.address, &dir));
    let checking = std::thread::spawn({
        let account = account.clone();
        move || account.refresh().state
    });
    std::thread::sleep(Duration::from_millis(200));
    let leaving = std::thread::spawn({
        let account = account.clone();
        move || account.sign_out().reached_server
    });
    std::thread::sleep(Duration::from_millis(200));
    assert_eq!(account.status().state, AccountState::SignedOut);

    // The late answer of the check brings nothing back.
    assert_eq!(checking.join().unwrap(), AccountState::SignedOut);
    assert!(leaving.join().unwrap());
    assert_eq!(std::fs::read_dir(&dir).unwrap().count(), 0);
}

#[test]
fn no_network_and_server_trouble_never_sign_out() {
    let (server, dir) = (FakeServer::start(), data_dir("offline"));
    save("http://127.0.0.1:1", &dir, 1);
    assert_eq!(account_at("http://127.0.0.1:1", &dir).refresh().state, AccountState::SignedIn);
    for (status, body) in [(429, "{}"), (500, "{}"), (503, r#"{"error":"temporarily_unavailable"}"#), (400, r#"{"error":"invalid_request"}"#), (400, "<html>"), (401, "{}"), (302, ""), (200, "{}")] {
        save(&server.address, &dir, 1);
        server.change(|script| script.refresh_answer = Some((status, body.into())));
        let account = account_at(&server.address, &dir);
        assert_eq!(account.refresh().state, AccountState::SignedIn, "{status} {body}");
        assert!(std::fs::read_to_string(dir.join(FILE)).unwrap().contains("refresh-1"));
    }
    for status in [401, 403, 500] {
        save(&server.address, &dir, FAR);
        server.change(|script| {
            script.refresh_answer = None;
            script.me_answer = Some((status, "{}".into()));
        });
        assert_eq!(account_at(&server.address, &dir).refresh().state, AccountState::SignedIn, "me {status}");
    }
}

#[test]
fn signed_out_it_asks_nobody_anything() {
    let (server, dir) = (FakeServer::start(), data_dir("quiet"));
    let account = account_at(&server.address, &dir);
    account.refresh();
    account.sign_out();
    account.forget();
    account.cancel();
    assert!(server.seen().is_empty());
    assert_eq!(std::fs::read_dir(&dir).unwrap().count(), 0);
}

#[test]
fn a_damaged_file_asks_to_sign_in_again() {
    let (server, dir) = (FakeServer::start(), data_dir("damaged"));
    let big = "x".repeat(200_000);
    for text in ["", "{", "null", "[]", "{\"server\":5}", "\u{0}\u{0}", big.as_str()] {
        std::fs::write(dir.join(FILE), text).unwrap();
        assert_eq!(account_at(&server.address, &dir).refresh().state, AccountState::Ended);
    }
    std::fs::write(dir.join(FILE), [0xff, 0xfe, 0x00]).unwrap();
    assert_eq!(account_at(&server.address, &dir).refresh().state, AccountState::Ended);
    std::fs::remove_file(dir.join(FILE)).unwrap();
    std::fs::create_dir(dir.join(FILE)).unwrap();
    assert_eq!(account_at(&server.address, &dir).refresh().state, AccountState::Ended);
    assert!(server.seen().is_empty());
}

#[test]
fn tokens_never_go_to_a_server_they_are_not_from() {
    let (server, dir) = (FakeServer::start(), data_dir("other-server"));
    save("https://api.elsewhere.example", &dir, FAR);
    let account = account_at(&server.address, &dir);
    assert_eq!(account.refresh().state, AccountState::Ended);
    account.sign_out();
    assert!(server.seen().is_empty());
}

#[test]
fn only_real_pictures_from_safe_addresses_are_shown() {
    let (server, dir) = (FakeServer::start(), data_dir("picture"));
    let try_picture = |path: &str, bytes: &[u8]| {
        save(&server.address, &dir, FAR);
        let _ = std::fs::remove_file(dir.join("account-picture"));
        server.change(|script| {
            script.picture_path = path.into();
            script.picture = bytes.to_vec();
        });
        account_at(&server.address, &dir).refresh().picture
    };
    assert!(try_picture("/ok.png", support::PNG).is_some());
    assert!(try_picture("/ok.jpg", b"\xff\xd8\xff\xe0 jpeg").unwrap().starts_with("data:image/jpeg;"));
    assert_eq!(try_picture("/a.svg", b"<svg onload=alert(1)>"), None);
    assert_eq!(try_picture("/a.html", b"<html>"), None);
    assert_eq!(try_picture("/big.png", &[support::PNG, &vec![0; 3_000_000]].concat()), None);
    for address in ["http://127.0.0.1:1/a.png", "file:///etc/passwd", "ftp://x/a.png", "not an address", "http://plain.example/a.png"] {
        assert_eq!(try_picture(address, support::PNG), None, "{address}");
    }
}

#[test]
fn many_refreshes_at_once_swap_the_tokens_one_at_a_time() {
    let (server, dir) = (FakeServer::start(), data_dir("at-once"));
    save(&server.address, &dir, 1);
    let account = Arc::new(account_at(&server.address, &dir));
    let threads: Vec<_> = (0..8).map(|_| (account.clone(), ())).map(|(account, ())| std::thread::spawn(move || account.refresh().state)).collect();
    for thread in threads {
        assert_eq!(thread.join().unwrap(), AccountState::SignedIn);
    }
    assert_eq!(server.seen().iter().filter(|line| line.contains("grant_type=refresh_token")).count(), 1);
}

#[cfg(unix)]
#[test]
fn only_the_owner_can_read_the_file() {
    use std::os::unix::fs::PermissionsExt;
    let (server, dir) = (FakeServer::start(), data_dir("owner"));
    save(&server.address, &dir, 1);
    std::fs::set_permissions(dir.join(FILE), std::fs::Permissions::from_mode(0o644)).unwrap();
    account_at(&server.address, &dir).refresh();
    for name in [FILE, "account-picture"] {
        assert_eq!(std::fs::metadata(dir.join(name)).unwrap().permissions().mode() & 0o777, 0o600, "{name}");
    }
}

#[test]
fn nothing_printed_holds_a_token() {
    let (server, dir) = (FakeServer::start(), data_dir("printed"));
    save(&server.address, &dir, FAR);
    let status = account_at(&server.address, &dir).status();
    for text in [format!("{status:?}"), serde_json::to_string(&status).unwrap()] {
        assert!(!text.contains("access-1") && !text.contains("refresh-1"), "{text}");
    }
}
