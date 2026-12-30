//! A shared folder as another Folio Note made it, and what saving it left.
#![allow(dead_code)]
use super::{CODE, Desk, file_block, hash_of, linked, quiet};
use flate2::Compression;
use flate2::write::GzEncoder;
use folio_share::{Content, Problem, Target, look, save_opened};
use folio_store::Node;
use serde_json::{Value, json};
use std::io::Write;

pub fn serve(desk: &Desk, document: &Value) {
    let mut packer = GzEncoder::new(Vec::new(), Compression::fast());
    packer.write_all(document.to_string().as_bytes()).unwrap();
    let packed = packer.finish().unwrap();
    desk.server.change(|script| script.content = packed);
}

pub fn page(title: &str, blocks: Vec<Value>) -> Value {
    json!({"kind": "page", "title": title, "page": {"icon": "", "layout": {}, "doc": {"type": "doc", "content": blocks}}})
}

pub fn file(title: &str, key: &str) -> Value {
    json!({"kind": "file", "title": title, "icon": "", "file": key})
}

pub fn about(desk: &Desk, name: &str, bytes: &[u8]) -> Value {
    json!({"url": format!("{}/docs/{name}", desk.server.address), "name": name, "mime": "image/png", "size": bytes.len(), "sha256": hash_of(bytes), "kind": "image"})
}

/// Two pages and two files, one of them lost.
pub fn document(desk: &Desk) -> Value {
    desk.server.change(|script| {
        script.files.insert("/docs/a.png".into(), b"first".to_vec());
        script.files.insert("/docs/b.pdf".into(), b"second".to_vec());
    });
    let links: Vec<Value> = ["folio://item/2", "folio://item/1", "folio://item/3", "folio://item/9", "folio://item/x", "https://example.com"].into_iter().map(linked).collect();
    let mut blocks = links;
    blocks.push(file_block("a"));
    json!({"v": 1, "kind": "folio", "format": 2, "live": false, "title": "Trip", "files": ["1", "2"],
        "folder": {"icon": "img:a", "items": [page("Plan", blocks), file("ticket.pdf", "b"), page("No\u{7}tes", vec![linked("folio://item/0")]), file("lost", "missing")]},
        "attachments": {"a": about(desk, "a.png", b"first"), "b": about(desk, "b.pdf", b"second")}})
}

pub fn save_content(desk: &Desk, edit: impl FnOnce(&mut Content)) -> Result<Node, Problem> {
    let opened = look(&desk.api, CODE, &quiet())?;
    let mut content = opened.content.clone();
    edit(&mut content);
    let target = Target { store: &desk.store, files_dir: &desk.files_dir, space_id: desk.space_id() };
    save_opened(&desk.api, &opened, &content, &target, &quiet())
}

pub fn save(desk: &Desk) -> Result<Node, Problem> {
    save_content(desk, |_| ())
}

pub fn children(desk: &Desk, parent: i64) -> Vec<Node> {
    let space_id = desk.space_id();
    let nodes = desk.store.lock().unwrap().list_nodes(space_id).unwrap();
    nodes.into_iter().filter(|node| node.parent_id == Some(parent)).collect()
}

pub fn blocks(desk: &Desk, id: i64) -> Value {
    serde_json::from_str::<Value>(&desk.store.lock().unwrap().get_page(id).unwrap().content).unwrap()["content"].clone()
}

pub fn nothing_was_saved(desk: &Desk) {
    assert_eq!((desk.page_count(), desk.stored_files()), (1, vec![]));
}
