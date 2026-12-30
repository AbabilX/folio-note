mod support;

use flate2::Compression;
use flate2::write::GzEncoder;
use folio_share::{Content, Problem, Target, look, save_opened};
use serde_json::{Value, json};
use std::io::Write;
use support::{CODE, Desk, file_block, hash_of, quiet};

fn packed(document: &Value) -> Vec<u8> {
    let mut packer = GzEncoder::new(Vec::new(), Compression::fast());
    packer.write_all(document.to_string().as_bytes()).unwrap();
    packer.finish().unwrap()
}

/// A page with two files, as another Folio Note shared it.
fn document(desk: &Desk) -> Value {
    let about = |name: &str, bytes: &[u8]| json!({"url": format!("{}/docs/{name}", desk.server.address), "name": name, "mime": "image/png", "size": bytes.len(), "sha256": hash_of(bytes), "kind": "image"});
    desk.server.change(|script| {
        script.files.insert("/docs/a.png".into(), b"first".to_vec());
        script.files.insert("/docs/b.png".into(), b"second".to_vec());
    });
    json!({"v": 1, "kind": "folio", "format": 1, "live": false, "title": "Trip", "files": ["1", "2"],
        "page": {"icon": "img:b", "layout": {"font": "serif", "cover": {"kind": "image", "id": "b", "y": 50}}, "doc": {"type": "doc", "content": [file_block("a"), file_block("b"), file_block("0000")]}},
        "attachments": {"a": about("a.png", b"first"), "b": about("b.png", b"second")}})
}

fn serve(desk: &Desk, document: &Value) {
    desk.server.change(|script| script.content = packed(document));
}

fn save(desk: &Desk) -> Result<folio_store::Node, Problem> {
    let opened = look(&desk.api, CODE, &quiet())?;
    let target = Target { store: &desk.store, files_dir: &desk.files_dir, space_id: desk.space_id() };
    save_opened(&desk.api, &opened, &opened.content, &target, &quiet())
}

fn nothing_was_saved(desk: &Desk) {
    assert_eq!((desk.page_count(), desk.stored_files()), (1, vec![]));
    let left = desk.store.lock().unwrap().get_attachment(&hash_of(b"first"), &desk.files_dir);
    assert!(left.is_err());
}

#[test]
fn a_shared_page_is_looked_at_and_then_saved_with_new_ids() {
    let desk = Desk::new();
    std::fs::remove_file(desk.dir.join("account.key")).unwrap();
    serve(&desk, &document(&desk));
    let opened = look(&desk.api, CODE, &quiet()).unwrap();
    assert_eq!((opened.title.as_str(), opened.owner.as_str(), opened.file_count(), opened.bytes()), ("Trip", "Nila", 2, 11));
    assert_eq!(desk.page_count(), 1, "looking saved something");
    let node = save(&desk).unwrap();
    let (first, second) = (hash_of(b"first"), hash_of(b"second"));
    assert_eq!((node.title.as_str(), node.icon.as_str()), ("Trip", format!("img:{second}").as_str()));
    assert!(node.layout.contains(&second) && node.layout.contains("serif"));
    let content: Value = serde_json::from_str(&desk.store.lock().unwrap().get_page(node.id).unwrap().content).unwrap();
    let ids: Vec<&str> = content["content"].as_array().unwrap().iter().map(|block| block["attrs"]["id"].as_str().unwrap()).collect();
    assert_eq!(ids, [&first, &second, "missing"]);
    assert_eq!(desk.stored_files(), { let mut names = vec![format!("{first}.png"), format!("{second}.png")]; names.sort(); names });
    assert_eq!(desk.sharing().link(node.id).unwrap(), None, "the saved page is tied to the link");
    assert!(desk.server.seen().iter().all(|seen| !seen.headers.contains_key("authorization")));
}

#[test]
fn an_unpacked_answer_is_read_too() {
    let desk = Desk::new();
    let text = document(&desk).to_string().into_bytes();
    desk.server.change(|script| script.content = text);
    assert!(save(&desk).is_ok());
}

#[test]
fn a_wrong_size_a_wrong_hash_or_a_lost_file_leaves_nothing() {
    let desk = Desk::new();
    serve(&desk, &document(&desk));
    for bytes in [Some(&b"secon!"[..]), Some(b"second and more"), Some(b"sec"), None] {
        desk.server.change(|script| match bytes {
            Some(bytes) => drop(script.files.insert("/docs/b.png".into(), bytes.to_vec())),
            None => drop(script.files.remove("/docs/b.png")),
        });
        assert_eq!(save(&desk).map(|_| ()), Err(Problem::Damaged));
        nothing_was_saved(&desk);
    }
}

#[test]
fn a_page_that_cannot_be_written_leaves_no_file() {
    let desk = Desk::new();
    let mut large = document(&desk);
    let text = "a".repeat(6 * 1024 * 1024);
    large["page"]["doc"]["content"].as_array_mut().unwrap().push(json!({"type": "paragraph", "content": [{"type": "text", "text": text}]}));
    serve(&desk, &large);
    assert_eq!(save(&desk).map(|_| ()), Err(Problem::NotSaved));
    nothing_was_saved(&desk);
}

#[test]
fn addresses_outside_the_file_server_are_never_asked() {
    let desk = Desk::new();
    let here = desk.server.address.clone();
    let evil = [
        "https://evil.com/docs/a.png".to_string(), format!("{here}.evil.com/docs/a.png"), format!("{here}@evil.com/docs/a.png"), format!("{here}/other/a.png"),
        format!("{here}/docs/../folio/v1/me"), format!("{here}/docs/%2e%2e/a"), format!("{here}/docs/a.png?x=1"), format!("{here}/docs/a/b.png"), format!("{here}/docs/"),
        "file:///etc/passwd".into(), "http://169.254.169.254/docs/a.png".into(), String::new(),
    ];
    for url in evil {
        let mut document = document(&desk);
        document["attachments"]["a"]["url"] = json!(url);
        serve(&desk, &document);
        assert_eq!(save(&desk).map(|_| ()), Err(Problem::Damaged), "{url}");
    }
    assert!(desk.server.lines().iter().all(|line| line.starts_with("GET /docs/v1/public/")));
    nothing_was_saved(&desk);
}

#[test]
fn too_much_is_refused_before_any_file_is_fetched() {
    let desk = Desk::new();
    let mut one_large = document(&desk);
    one_large["attachments"]["a"]["size"] = json!(25 * 1024 * 1024 + 1);
    let mut negative = document(&desk);
    negative["attachments"]["a"]["size"] = json!(-1);
    let mut many = document(&desk);
    let file = many["attachments"]["a"].clone();
    (0..201).for_each(|index| many["attachments"][format!("f{index}")] = file.clone());
    let mut together = document(&desk);
    (0..5).for_each(|index| together["attachments"][format!("f{index}")] = { let mut file = file.clone(); file["size"] = json!(24 * 1024 * 1024); file });
    for document in [one_large, negative, many, together] {
        serve(&desk, &document);
        assert_eq!(look(&desk.api, CODE, &quiet()).map(|_| ()), Err(Problem::Damaged));
    }
    desk.server.change(|script| script.content = packed(&json!("a".repeat(13 * 1024 * 1024))));
    assert_eq!(look(&desk.api, CODE, &quiet()).map(|_| ()), Err(Problem::Damaged), "a packed bomb was opened");
}

#[test]
fn other_kinds_of_links_say_what_they_are() {
    let desk = Desk::new();
    let changed = |key: &str, value: Value| { let mut document = document(&desk); document[key] = value; document };
    let nested = format!("{{\"kind\":\"folio\",\"format\":1,\"page\":{}1{}}}", "[".repeat(5000), "]".repeat(5000));
    let cases = [
        (packed(&changed("format", json!(3))), Problem::NewerFormat),
        (packed(&changed("format", json!("x"))), Problem::Damaged),
        (packed(&changed("kind", json!("docs"))), Problem::NotFolio),
        (packed(&changed("page", json!({"doc": {"type": "table"}}))), Problem::Damaged),
        (nested.into_bytes(), Problem::Damaged),
        (b"\x1f\x8bbroken".to_vec(), Problem::Damaged),
        (b"<html>".to_vec(), Problem::Damaged),
    ];
    for (content, problem) in cases {
        desk.server.change(|script| script.content = content);
        assert_eq!(look(&desk.api, CODE, &quiet()).map(|_| ()), Err(problem));
    }
    assert_eq!(look(&desk.api, "../me", &quiet()).map(|_| ()), Err(Problem::BadLink));
    for (status, word, problem) in [(404, "not_found", Problem::NotFound), (503, "unavailable", Problem::TryLater), (429, "", Problem::TooFast)] {
        desk.server.refuse("GET /docs/v1/public/", status, word);
        assert_eq!(look(&desk.api, CODE, &quiet()).map(|_| ()), Err(problem));
    }
}

#[test]
fn cancelling_leaves_nothing() {
    let desk = Desk::new();
    serve(&desk, &document(&desk));
    let opened = look(&desk.api, CODE, &quiet()).unwrap();
    let meter = quiet();
    meter.cancel();
    let target = Target { store: &desk.store, files_dir: &desk.files_dir, space_id: desk.space_id() };
    let content: Content = opened.content.clone();
    assert_eq!(save_opened(&desk.api, &opened, &content, &target, &meter).map(|_| ()), Err(Problem::Cancelled));
    nothing_was_saved(&desk);
}
