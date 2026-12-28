mod support;

use folio_share::{Problem, preview};
use serde_json::json;
use support::{Desk, FakeServer, file_block, page_with, quiet};

fn send(desk: &Desk, days: Option<u8>) -> Result<(), Problem> {
    let file = desk.add_file("a.pdf", b"%PDF");
    desk.sharing().send(desk.page_id, "Trip", &page_with(vec![file_block(&file)]), days, &quiet()).map(|_| ())
}

#[test]
fn every_word_of_the_server_is_understood_and_the_old_link_stays() {
    let desk = Desk::new();
    send(&desk, Some(7)).unwrap();
    let words = [
        ("POST /folio/v1/uploads", 400, "invalid_file", Problem::InvalidFile),
        ("POST /folio/v1/uploads", 409, "storage_full", Problem::StorageFull),
        ("POST /folio/v1/uploads", 413, "too_large", Problem::TooLarge),
        ("PUT /put/", 403, "", Problem::ServerError),
        ("PUT /folio/v1/shares", 400, "invalid_days", Problem::InvalidDays),
        ("PUT /folio/v1/shares", 400, "invalid_document", Problem::InvalidDocument),
        ("PUT /folio/v1/shares", 400, "file_missing", Problem::FileMissing),
        ("PUT /folio/v1/shares", 409, "too_many_shares", Problem::TooManyShares),
        ("PUT /folio/v1/shares", 403, "suspended", Problem::NotAllowed),
        ("PUT /folio/v1/shares", 429, "rate_limited", Problem::TooFast),
        ("PUT /folio/v1/shares", 500, "server_error", Problem::ServerError),
        ("PUT /folio/v1/shares", 503, "unavailable", Problem::TryLater),
        ("POST /folio/v1/uploads", 503, "unavailable", Problem::TryLater),
        ("PUT /folio/v1/shares", 302, "", Problem::ServerError),
        ("PUT /folio/v1/shares", 404, "", Problem::ServerError),
    ];
    for (start, status, word, problem) in words {
        desk.server.refuse(start, status, word);
        assert_eq!(send(&desk, None), Err(problem), "{start} {status} {word}");
        assert!(desk.sharing().link(desk.page_id).unwrap().is_some(), "{word} forgot the link");
    }
}

#[test]
fn a_link_is_forgotten_only_when_it_is_not_found() {
    let desk = Desk::new();
    send(&desk, Some(7)).unwrap();
    for start in ["PATCH", "DELETE"] {
        desk.server.refuse(start, 503, "unavailable");
        let outcome = if start == "PATCH" { desk.sharing().set_days(desk.page_id, 15).map(|_| ()) } else { desk.sharing().turn_off(desk.page_id) };
        assert_eq!(outcome, Err(Problem::TryLater));
        assert!(desk.sharing().link(desk.page_id).unwrap().is_some());
    }
    desk.server.refuse("POST /folio/v1/uploads", 404, "not_found");
    assert_eq!(send(&desk, None), Err(Problem::NotFound));
    assert_eq!(desk.sharing().link(desk.page_id).unwrap(), None);
    assert_eq!(send(&desk, None), Err(Problem::NotFound), "an update made a new link by itself");
}

#[test]
fn another_account_never_forgets_the_link() {
    let desk = Desk::new();
    send(&desk, Some(7)).unwrap();
    desk.sign_in("rafi", "access-1");
    desk.server.refuse("DELETE", 404, "not_found");
    assert_eq!(desk.sharing().turn_off(desk.page_id), Err(Problem::OtherAccount));
    assert!(desk.sharing().link(desk.page_id).unwrap().is_some());
}

#[test]
fn the_days_change_and_the_link_is_turned_off() {
    let desk = Desk::new();
    send(&desk, Some(7)).unwrap();
    assert_eq!(desk.sharing().set_days(desk.page_id, 15).unwrap().days, 15);
    assert_eq!(desk.sharing().set_days(desk.page_id, 30), Err(Problem::InvalidDays));
    desk.sharing().turn_off(desk.page_id).unwrap();
    assert_eq!(desk.sharing().link(desk.page_id).unwrap(), None);
    assert_eq!(desk.server.lines().last().unwrap(), "DELETE /folio/v1/shares/abcdefghjk");
}

#[test]
fn an_expired_link_is_no_link() {
    let desk = Desk::new();
    desk.server.change(|script| script.expires_at = "2020-01-01T00:00:00Z".into());
    send(&desk, Some(7)).unwrap();
    assert_eq!(desk.sharing().link(desk.page_id).unwrap(), None);
}

#[test]
fn nothing_is_asked_when_it_cannot_be_shared() {
    let desk = Desk::new();
    desk.store.lock().unwrap().trash_node(desk.page_id).unwrap();
    assert_eq!(send(&desk, Some(7)), Err(Problem::PageGone));
    desk.store.lock().unwrap().restore_node(desk.page_id).unwrap();
    assert_eq!(send(&desk, Some(8)), Err(Problem::InvalidDays));
    let long: String = (0..13 * 1024 * 1024).map(|_| 'a').collect();
    let page = page_with(vec![json!({"type": "paragraph", "content": [{"type": "text", "text": long}]})]);
    assert_eq!(desk.sharing().send(desk.page_id, "Trip", &page, Some(7), &quiet()).map(|_| ()), Err(Problem::PageTooLarge));
    // The document is 3 levels above "doc", and each quote adds 2.
    let nested = |quotes: usize| page_with(vec![(0..quotes).fold(json!({"type": "paragraph"}), |inside, _| json!({"type": "blockquote", "content": [inside]}))]);
    assert_eq!(desk.sharing().send(desk.page_id, "Trip", &nested(120), Some(7), &quiet()).map(|_| ()), Err(Problem::PageTooDeep));
    std::fs::remove_file(desk.dir.join("account.key")).unwrap();
    assert_eq!(send(&desk, Some(7)), Err(Problem::SignedOut));
    assert!(desk.server.lines().is_empty());
}

#[test]
fn large_files_are_named_before_anything_is_sent() {
    let desk = Desk::new();
    let large = desk.add_file("long film.mp4", &vec![0; 25 * 1024 * 1024 + 1]);
    let small = desk.add_file("a.pdf", b"%PDF");
    let page = page_with(vec![file_block(&large), file_block(&small)]);
    let told = preview(&desk.store, &desk.files_dir, &page).unwrap();
    assert_eq!((told.files, told.too_large.len(), told.too_large[0].name.as_str(), told.too_many, told.too_much), (2, 1, "long film.mp4", false, false));
    assert_eq!(desk.sharing().send(desk.page_id, "Trip", &page, Some(7), &quiet()).map(|_| ()), Err(Problem::FilesTooLarge));
    assert!(desk.server.lines().is_empty());
}

#[test]
fn a_server_that_names_a_strange_address_gets_no_file() {
    let desk = Desk::new();
    let evil = FakeServer::start();
    for (url, upload_url) in [(format!("{}/docs/a.bin", evil.address), format!("{}/put/a", desk.server.address)), (format!("{}/docs/a.bin", desk.server.address), format!("{}/put/a", evil.address))] {
        let body = json!({"success": true, "data": {"files": [{"id": "1", "url": url, "upload_url": upload_url, "headers": {}}]}}).to_string();
        desk.server.change(|script| script.refusals = vec![("POST /folio/v1/uploads".into(), 200, body)]);
        assert_eq!(send(&desk, Some(7)), Err(Problem::ServerError));
    }
    assert!(evil.lines().is_empty());
}
