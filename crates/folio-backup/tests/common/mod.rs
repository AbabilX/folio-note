#![allow(dead_code)]

use folio_store::{Node, Store};
use serde_json::json;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::sync::atomic::{AtomicUsize, Ordering};

static NEXT: AtomicUsize = AtomicUsize::new(0);

pub struct Notes {
    pub store: Mutex<Store>,
    pub root: PathBuf,
    pub files_dir: PathBuf,
    pub work_dir: PathBuf,
}

pub fn fresh_dir(label: &str) -> PathBuf {
    let dir = std::env::temp_dir().join(format!("folio-backup-test-{}-{}-{label}", std::process::id(), NEXT.fetch_add(1, Ordering::SeqCst)));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).unwrap();
    dir
}

impl Notes {
    pub fn new() -> Self {
        let root = fresh_dir("notes");
        let files_dir = root.join("files");
        std::fs::create_dir_all(&files_dir).unwrap();
        let store = Store::open(&root.join("folio.db")).unwrap();
        Self { store: Mutex::new(store), files_dir, work_dir: root.join("work"), root }
    }

    pub fn space(&self) -> i64 {
        self.store.lock().unwrap().list_spaces().unwrap()[0].id
    }

    pub fn node(&self, parent: Option<i64>, kind: &str, title: &str) -> Node {
        let space = self.space();
        self.store.lock().unwrap().create_node(space, parent, kind, title, None).unwrap()
    }

    pub fn page(&self, parent: Option<i64>, title: &str, text: &str, attachment_ids: &[&str]) -> Node {
        let node = self.node(parent, "page", title);
        let mut blocks = vec![json!({"type": "paragraph", "content": [{"type": "text", "text": text}]})];
        for id in attachment_ids {
            blocks.push(json!({"type": "attachment", "attrs": {"id": id, "name": "x", "kind": "other", "mime": "text/plain", "size": 1}}));
        }
        let doc = json!({"type": "doc", "content": blocks}).to_string();
        self.store.lock().unwrap().save_page(node.id, &doc).unwrap();
        node
    }

    pub fn page_with_blocks(&self, parent: Option<i64>, title: &str, blocks: Vec<serde_json::Value>) -> Node {
        let node = self.node(parent, "page", title);
        let doc = json!({"type": "doc", "content": blocks}).to_string();
        self.store.lock().unwrap().save_page(node.id, &doc).unwrap();
        node
    }

    pub fn attach(&self, name: &str, bytes: &[u8]) -> String {
        self.store.lock().unwrap().save_attachment(bytes, name, "application/octet-stream", &self.files_dir).unwrap().id
    }

    pub fn file_node(&self, parent: Option<i64>, title: &str, attachment_id: &str) -> Node {
        let space = self.space();
        self.store.lock().unwrap().create_node(space, parent, "file", title, Some(attachment_id)).unwrap()
    }
}

pub fn zip_names(path: &Path) -> Vec<String> {
    let mut archive = zip::ZipArchive::new(std::fs::File::open(path).unwrap()).unwrap();
    let mut names: Vec<String> = (0..archive.len()).map(|index| archive.by_index(index).unwrap().name().unwrap().into_owned()).collect();
    names.sort();
    names
}

pub fn zip_text(path: &Path, entry: &str) -> String {
    let mut archive = zip::ZipArchive::new(std::fs::File::open(path).unwrap()).unwrap();
    let mut text = String::new();
    archive.by_name(entry).unwrap().read_to_string(&mut text).unwrap();
    text
}

pub fn text_block(text: &str) -> serde_json::Value {
    json!({"type": "paragraph", "content": [{"type": "text", "text": text}]})
}

pub fn link_block(label: &str, page_id: i64) -> serde_json::Value {
    let mark = json!({"type": "link", "attrs": {"href": format!("folio://page/{page_id}")}});
    json!({"type": "paragraph", "content": [{"type": "text", "text": label, "marks": [mark]}]})
}

pub fn image_block(id: &str, name: &str) -> serde_json::Value {
    json!({"type": "attachment", "attrs": {"id": id, "name": name, "kind": "image", "mime": "image/png", "size": 1}})
}

pub fn table_with(block: serde_json::Value) -> serde_json::Value {
    let header = json!({"type": "tableHeader", "content": [text_block("h")]});
    let cell = json!({"type": "tableCell", "content": [block]});
    json!({"type": "table", "content": [{"type": "tableRow", "content": [header]}, {"type": "tableRow", "content": [cell]}]})
}
