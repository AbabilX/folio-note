mod support;

use folio_share::{Meter, Problem};
use serde_json::json;
use std::sync::{Arc, Mutex};
use std::time::Duration;
use support::{Desk, file_block, hash_of, page_with, quiet, sample};

#[test]
fn a_page_with_files_becomes_a_link_that_is_remembered() {
    let desk = Desk::new();
    let photo = desk.add_file("photo.jpg", &sample("camera.jpg"));
    let sheet = desk.add_file("plan.xlsx", b"a sheet");
    let page = page_with(vec![file_block(&photo), file_block(&sheet), file_block("gone")]);
    let reports = Arc::new(Mutex::new(Vec::new()));
    let told = reports.clone();
    let meter = Meter::new(move |done, total| told.lock().unwrap().push((done, total)));
    let link = desk.sharing().send(desk.page_id, "ভ্রমণ", &page, Some(7), &meter).unwrap();
    assert_eq!((link.url.as_str(), link.days), ("https://docs.ababilx.com/abcdefghjk", 7));
    assert_eq!(desk.sharing().link(desk.page_id).unwrap(), Some(link));

    let document = desk.server.document();
    assert_eq!((&document["v"], &document["kind"], &document["format"], &document["title"]), (&json!(1), &json!("folio"), &json!(1), &json!("ভ্রমণ")));
    assert_eq!(document["files"].as_array().unwrap().len(), 2);
    let text = document.to_string();
    assert!(!text.contains(&photo), "the local id was sent");
    assert!(!text.contains(desk.dir.to_str().unwrap()), "a path was sent");
    let sent = document["page"]["doc"]["content"][0]["attrs"]["id"].as_str().unwrap();
    let about = &document["attachments"][sent];
    assert_eq!((&about["sha256"], &about["mime"], &about["kind"], &about["name"]), (&json!(sent), &json!("image/jpeg"), &json!("image"), &json!("photo.jpg")));
    let sheet_id = document["page"]["doc"]["content"][1]["attrs"]["id"].as_str().unwrap();
    assert_eq!(document["attachments"][sheet_id]["mime"], "application/octet-stream");
    assert_eq!(document["page"]["doc"]["content"][2]["attrs"]["id"], "missing");

    let uploads: Vec<_> = desk.server.seen().into_iter().filter(|seen| seen.line.starts_with("PUT /put/")).collect();
    let jpeg = uploads.iter().find(|seen| hash_of(&seen.body) == sent).expect("the promised bytes were not sent");
    assert!(!jpeg.body.windows(6).any(|part| part == b"SECRET"));
    assert_eq!((jpeg.headers["content-type"].as_str(), jpeg.headers["content-disposition"].as_str()), ("image/jpeg", "inline; filename=\"a\""));
    assert_eq!(jpeg.headers["content-length"], jpeg.body.len().to_string());
    assert!(uploads.iter().all(|seen| !seen.headers.contains_key("authorization") && !seen.headers.contains_key("transfer-encoding")));
    let reports = reports.lock().unwrap();
    let (done, total) = *reports.last().unwrap();
    assert!(done == total && total > 700 && reports.windows(2).all(|pair| pair[0].0 <= pair[1].0), "{reports:?}");
}

#[test]
fn an_update_keeps_the_link_and_sends_only_new_files() {
    let desk = Desk::new();
    let (old, new) = (desk.add_file("a.pdf", b"%PDF old"), desk.add_file("b.pdf", b"%PDF new"));
    desk.sharing().send(desk.page_id, "Trip", &page_with(vec![file_block(&old)]), Some(15), &quiet()).unwrap();
    desk.server.change(|script| {
        script.known.push(hash_of(b"%PDF old"));
        script.seen.clear();
    });
    let link = desk.sharing().send(desk.page_id, "Trip", &page_with(vec![file_block(&old), file_block(&new)]), None, &quiet()).unwrap();
    assert_eq!(link.days, 15);
    let lines = desk.server.lines();
    assert_eq!(lines.iter().filter(|line| line.starts_with("PUT /put/")).count(), 1);
    assert_eq!(lines.last().unwrap(), "PUT /folio/v1/shares/abcdefghjk");
    let asked: serde_json::Value = serde_json::from_slice(&desk.server.seen()[0].body).unwrap();
    assert_eq!(asked["code"], "abcdefghjk");
}

#[test]
fn the_same_picture_twice_is_sent_once() {
    let desk = Desk::new();
    let mut second = sample("camera.jpg");
    second.extend(b"another film");
    let ids = [desk.add_file("a.jpg", &sample("camera.jpg")), desk.add_file("b.jpg", &second)];
    desk.sharing().send(desk.page_id, "Trip", &page_with(ids.iter().map(|id| file_block(id)).collect()), Some(7), &quiet()).unwrap();
    assert_eq!(desk.server.lines().iter().filter(|line| line.starts_with("PUT /put/")).count(), 1);
    assert_eq!(desk.server.document()["files"].as_array().unwrap().len(), 1);
}

#[test]
fn an_old_token_is_swapped_and_the_page_sent() {
    let desk = Desk::new();
    desk.server.change(|script| script.access = "access-2".into());
    desk.sharing().send(desk.page_id, "Trip", &page_with(vec![]), Some(7), &quiet()).unwrap();
    assert_eq!(desk.server.lines(), ["POST /folio/v1/shares?days=7", "POST /auth/oauth/token", "POST /folio/v1/shares?days=7"]);
}

#[test]
fn many_files_are_asked_for_in_small_groups() {
    let desk = Desk::new();
    let blocks = (0..120).map(|index| file_block(&desk.add_file(&format!("{index}.txt"), format!("file {index}").as_bytes()))).collect();
    desk.sharing().send(desk.page_id, "Trip", &page_with(blocks), Some(7), &quiet()).unwrap();
    let asked = desk.server.seen().into_iter().filter(|seen| seen.line == "POST /folio/v1/uploads");
    let sizes: Vec<usize> = asked.map(|seen| serde_json::from_slice::<serde_json::Value>(&seen.body).unwrap()["files"].as_array().unwrap().len()).collect();
    assert_eq!(sizes, [50, 50, 20]);
}

#[test]
fn an_upload_that_breaks_off_is_tried_once_more() {
    let desk = Desk::new();
    let file = desk.add_file("a.pdf", &vec![7; 300_000]);
    desk.server.change(|script| script.drop_uploads = 1);
    desk.sharing().send(desk.page_id, "Trip", &page_with(vec![file_block(&file)]), Some(7), &quiet()).unwrap();
    let whole = desk.server.seen().into_iter().rfind(|seen| seen.line.starts_with("PUT /put/")).unwrap();
    assert_eq!(whole.body.len(), 300_000);
    desk.server.change(|script| script.drop_uploads = 9);
    assert_eq!(desk.sharing().send(desk.page_id, "Trip", &page_with(vec![file_block(&file)]), None, &quiet()), Err(Problem::Offline));
}

#[test]
fn cancelling_stops_the_upload_and_leaves_the_old_link() {
    let desk = Desk::new();
    let before = desk.sharing().send(desk.page_id, "Trip", &page_with(vec![]), Some(7), &quiet()).unwrap();
    let file = desk.add_file("film.mp4", &vec![1; 20_000_000]);
    desk.server.change(|script| {
        script.slow = Duration::from_millis(5);
        script.seen.clear();
    });
    let meter = quiet();
    std::thread::scope(|scope| {
        let sending = scope.spawn(|| desk.sharing().send(desk.page_id, "Trip", &page_with(vec![file_block(&file)]), None, &meter));
        while meter.done() == 0 {
            std::thread::sleep(Duration::from_millis(2));
        }
        meter.cancel();
        assert_eq!(sending.join().unwrap(), Err(Problem::Cancelled));
    });
    assert!(meter.done() < 20_000_000, "everything was sent anyway");
    assert_eq!(desk.sharing().link(desk.page_id).unwrap(), Some(before));
    assert!(!desk.server.lines().iter().any(|line| line.contains("/shares/")));
}
