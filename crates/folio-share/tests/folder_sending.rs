mod support;

use folio_share::{Content, Meter, Problem, preview};
use serde_json::{Value, json};
use std::time::Duration;
use support::{Desk, file_block, file_item, folder_with, linked, page_item, page_with, quiet, sample};

const MB: usize = 1024 * 1024;

fn send(desk: &Desk, folder: i64, content: &Content) -> Result<(), Problem> {
    desk.sharing().send(folder, "Trip", content, Some(7), &quiet()).map(|_| ())
}

fn uploads(desk: &Desk) -> usize {
    desk.server.lines().iter().filter(|line| line.starts_with("PUT /put/")).count()
}

#[test]
fn a_folder_goes_out_as_format_2_in_order() {
    let desk = Desk::new();
    let folder = desk.add_folder();
    let photo = desk.add_file("photo.jpg", &sample("camera.jpg"));
    let ticket = desk.add_file("ticket.pdf", b"%PDF ticket");
    let content = folder_with(vec![
        page_item("Plan", vec![file_block(&photo), linked("folio://item/1")]),
        file_item("ticket.pdf", &ticket),
        page_item("Notes", vec![]),
    ]);
    let link = desk.sharing().send(folder, "Trip", &content, Some(7), &quiet()).unwrap();
    assert_eq!(desk.sharing().link(folder).unwrap(), Some(link));

    let document = desk.server.document();
    assert_eq!((&document["v"], &document["kind"], &document["format"], &document["title"]), (&json!(1), &json!("folio"), &json!(2), &json!("Trip")));
    assert!(document.get("page").is_none());
    let items = document["folder"]["items"].as_array().unwrap();
    let told: Vec<(&Value, &Value)> = items.iter().map(|item| (&item["kind"], &item["title"])).collect();
    assert_eq!(told, [(&json!("page"), &json!("Plan")), (&json!("file"), &json!("ticket.pdf")), (&json!("page"), &json!("Notes"))]);
    assert_eq!(document["folder"]["icon"], "📁");
    let sent = items[0]["page"]["doc"]["content"][0]["attrs"]["id"].as_str().unwrap();
    assert_eq!(document["attachments"][sent]["mime"], "image/jpeg");
    let file = items[1]["file"].as_str().unwrap();
    assert_eq!(document["attachments"][file]["name"], "ticket.pdf");
    assert_eq!(items[0]["page"]["doc"]["content"][1]["content"][0]["marks"][1]["attrs"]["href"], "folio://item/1");
    let text = document.to_string();
    assert!(!text.contains(&photo), "a local id was sent");
    assert!(!text.contains(desk.dir.to_str().unwrap()), "a path was sent");
}

#[test]
fn icons_go_with_the_files_and_a_lost_one_is_marked() {
    let desk = Desk::new();
    let folder = desk.add_folder();
    let icon = desk.add_file("icon.jpg", &sample("camera.jpg"));
    let Content::Folder(mut inside) = folder_with(vec![file_item("gone", "gone"), file_item("empty", &desk.add_file("e.txt", b""))]) else { unreachable!() };
    inside.icon = format!("img:{icon}");
    send(&desk, folder, &Content::Folder(inside)).unwrap();
    let document = desk.server.document();
    assert_eq!(document["folder"]["items"][0]["file"], "missing");
    assert_eq!(document["folder"]["items"][1]["file"], "missing");
    let shown = document["folder"]["icon"].as_str().unwrap().strip_prefix("img:").unwrap().to_string();
    assert!(document["attachments"][&shown].is_object() && shown != icon);
}

#[test]
fn a_page_still_goes_out_as_format_1() {
    let desk = Desk::new();
    desk.sharing().send(desk.page_id, "Trip", &page_with(vec![]), Some(7), &quiet()).unwrap();
    let expected = json!({"v": 1, "kind": "folio", "format": 1, "live": false, "title": "Trip", "files": [], "attachments": {},
        "page": {"icon": "🌿", "layout": {"font": "serif", "small": false, "full": false, "cover": null}, "doc": {"type": "doc", "content": []}}});
    assert_eq!(desk.server.document(), expected);
}

#[test]
fn no_item_or_six_items_ask_nothing_and_five_are_sent() {
    let desk = Desk::new();
    let folder = desk.add_folder();
    let pages = |count: usize| folder_with((0..count).map(|index| page_item(&index.to_string(), vec![])).collect());
    assert_eq!(send(&desk, folder, &pages(0)), Err(Problem::FolderEmpty));
    assert_eq!(send(&desk, folder, &pages(6)), Err(Problem::TooManyItems));
    assert_eq!(preview(&desk.store, &desk.files_dir, &pages(6)), Err(Problem::TooManyItems));
    assert!(desk.server.lines().is_empty());
    send(&desk, folder, &pages(5)).unwrap();
}

#[test]
fn the_files_of_a_folder_may_be_25_mb_together_and_no_more() {
    let desk = Desk::new();
    let folder = desk.add_folder();
    let half = desk.add_file("a.bin", &vec![1; 12 * MB]);
    let rest = desk.add_file("b.bin", &vec![2; 13 * MB]);
    let more = desk.add_file("c.bin", b"x");
    let fits = folder_with(vec![file_item("a", &half), page_item("p", vec![file_block(&rest), file_block(&half)])]);
    let over = folder_with(vec![file_item("a", &half), file_item("b", &rest), file_item("c", &more)]);
    assert!(!preview(&desk.store, &desk.files_dir, &fits).unwrap().too_much);
    let told = preview(&desk.store, &desk.files_dir, &over).unwrap();
    assert!(told.too_much && told.too_large.is_empty() && told.files == 3);
    assert_eq!(send(&desk, folder, &over), Err(Problem::FolderTooLarge));
    assert!(desk.server.lines().is_empty());
    send(&desk, folder, &fits).unwrap();
}

#[test]
fn the_same_picture_in_two_pages_is_sent_once() {
    let desk = Desk::new();
    let folder = desk.add_folder();
    let photo = desk.add_file("a.jpg", &sample("camera.jpg"));
    send(&desk, folder, &folder_with(vec![page_item("a", vec![file_block(&photo)]), page_item("b", vec![file_block(&photo)]), file_item("c", &photo)])).unwrap();
    assert_eq!(uploads(&desk), 1);
    assert_eq!(desk.server.document()["files"].as_array().unwrap().len(), 1);
}

#[test]
fn the_kind_of_the_node_must_fit_and_a_trashed_folder_is_gone() {
    let desk = Desk::new();
    let folder = desk.add_folder();
    let content = folder_with(vec![page_item("a", vec![])]);
    assert_eq!(send(&desk, desk.page_id, &content), Err(Problem::PageGone));
    assert_eq!(send(&desk, folder, &page_with(vec![])), Err(Problem::PageGone));
    desk.store.lock().unwrap().trash_node(folder).unwrap();
    assert_eq!(send(&desk, folder, &content), Err(Problem::PageGone));
    assert!(desk.server.lines().is_empty());
}

#[test]
fn a_folder_link_is_updated_and_turned_off() {
    let desk = Desk::new();
    let folder = desk.add_folder();
    let content = folder_with(vec![page_item("a", vec![])]);
    send(&desk, folder, &content).unwrap();
    desk.sharing().send(folder, "Trip", &content, None, &quiet()).unwrap();
    assert_eq!(desk.server.lines().last().unwrap(), "PUT /folio/v1/shares/abcdefghjk");
    desk.sharing().turn_off(folder).unwrap();
    assert_eq!(desk.sharing().link(folder).unwrap(), None);
}

#[test]
fn cancelling_in_the_middle_leaves_no_link() {
    let desk = Desk::new();
    let folder = desk.add_folder();
    let film = desk.add_file("film.mp4", &vec![1; 20_000_000]);
    desk.server.change(|script| script.slow = Duration::from_millis(5));
    let meter = Meter::new(|_, _| ());
    std::thread::scope(|scope| {
        let sending = scope.spawn(|| desk.sharing().send(folder, "Trip", &folder_with(vec![file_item("film", &film)]), Some(7), &meter));
        while meter.done() == 0 {
            std::thread::sleep(Duration::from_millis(2));
        }
        meter.cancel();
        assert_eq!(sending.join().unwrap(), Err(Problem::Cancelled));
    });
    assert_eq!(desk.sharing().link(folder).unwrap(), None);
    assert!(!desk.server.lines().iter().any(|line| line.contains("/shares")));
}

#[test]
fn the_text_of_the_web_page_is_read_as_a_page_or_a_folder() {
    let page = r#"{"page": {"icon": "", "layout": {}, "doc": {"type": "doc"}}}"#;
    assert!(matches!(Content::from_text(page), Ok(Content::Page(_))));
    let folder = r#"{"folder": {"icon": "", "items": [{"kind": "file", "title": "a", "icon": "", "file": "x"}]}}"#;
    assert!(matches!(Content::from_text(folder), Ok(Content::Folder(_))));
    for bad in [r#"{"doc": {"type": "doc"}}"#, r#"{"folder": {"items": [{"kind": "folder"}]}}"#, r#"{"folder": {"items": [{"kind": "page", "page": {"doc": {"type": "x"}}}]}}"#, "7"] {
        assert_eq!(Content::from_text(bad), Err(Problem::InvalidDocument), "{bad}");
    }
    let deep = format!("{{\"page\":{}{}}}", "[".repeat(5000), "]".repeat(5000));
    assert_eq!(Content::from_text(&deep), Err(Problem::PageTooDeep));
}
