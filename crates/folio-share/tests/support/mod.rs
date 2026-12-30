//! A notebook of a test's own, and a stand-in for the servers.
#![allow(dead_code)]
mod server;
pub mod shared_folder;

#[allow(unused_imports)]
pub use server::{CODE, FakeServer, Seen, hash_of};

use folio_account::{Account, Config, ShareAddresses};
use folio_share::{Api, Content, Folder, Item, Meter, SharePage, Sharing};
use folio_store::Store;
use serde_json::{Value, json};
use std::path::PathBuf;
use std::sync::Mutex;
use std::sync::atomic::{AtomicUsize, Ordering};

pub struct Desk {
    pub server: FakeServer,
    pub api: Api,
    pub account: Account,
    pub store: Mutex<Store>,
    pub dir: PathBuf,
    pub files_dir: PathBuf,
    pub page_id: i64,
}

pub fn sample(name: &str) -> Vec<u8> {
    std::fs::read(PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("tests/samples").join(name)).unwrap()
}

pub fn quiet() -> Meter {
    Meter::new(|_, _| ())
}

fn data_dir() -> PathBuf {
    static NEXT: AtomicUsize = AtomicUsize::new(0);
    let dir = std::env::temp_dir().join(format!("folio-share-{}-{}", std::process::id(), NEXT.fetch_add(1, Ordering::SeqCst)));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(dir.join("files")).unwrap();
    dir
}

impl Desk {
    pub fn new() -> Self {
        let (server, dir) = (FakeServer::start(), data_dir());
        let address = server.address.clone();
        let store = Store::open(&dir.join("folio.db")).unwrap();
        let space = store.list_spaces().unwrap()[0].id;
        let page_id = store.create_node(space, None, "page", "Trip", None).unwrap().id;
        let desk = Self {
            api: Api::new(ShareAddresses::new(&address, &address).unwrap(), "0.1.0"),
            account: Account::new(Config::new(&address, &address, "ababilx-folio"), &dir, "0.1.0"),
            store: Mutex::new(store),
            files_dir: dir.join("files"),
            server,
            dir,
            page_id,
        };
        desk.sign_in("nila", "access-1");
        desk
    }

    pub fn sign_in(&self, username: &str, token: &str) {
        let saved = json!({"server": self.server.address, "access_token": token, "refresh_token": "refresh-1", "expires_at": 99_999_999_999u64, "name": "Nila", "username": username, "picture_url": "", "ended": false});
        std::fs::write(self.dir.join("account.key"), saved.to_string()).unwrap();
    }

    pub fn add_folder(&self) -> i64 {
        let space_id = self.space_id();
        self.store.lock().unwrap().create_node(space_id, None, "folder", "Trip", None).unwrap().id
    }

    pub fn sharing(&self) -> Sharing<'_> {
        Sharing { api: &self.api, account: &self.account, store: &self.store, files_dir: &self.files_dir }
    }

    pub fn space_id(&self) -> i64 {
        self.store.lock().unwrap().list_spaces().unwrap()[0].id
    }

    pub fn add_file(&self, name: &str, bytes: &[u8]) -> String {
        self.store.lock().unwrap().save_attachment(bytes, name, "image/png", &self.files_dir).unwrap().id
    }

    pub fn stored_files(&self) -> Vec<String> {
        let mut names: Vec<String> = std::fs::read_dir(&self.files_dir).unwrap().map(|entry| entry.unwrap().file_name().into_string().unwrap()).collect();
        names.sort();
        names
    }

    pub fn page_count(&self) -> usize {
        let space_id = self.space_id();
        self.store.lock().unwrap().list_nodes(space_id).unwrap().len()
    }
}

pub fn file_block(id: &str) -> Value {
    json!({"type": "attachment", "attrs": {"id": id, "name": "x", "kind": "image", "mime": "image/png", "size": 1}})
}

fn share_page(icon: &str, blocks: Vec<Value>) -> SharePage {
    SharePage { icon: icon.into(), layout: json!({"font": "serif", "small": false, "full": false, "cover": null}), doc: json!({"type": "doc", "content": blocks}) }
}

pub fn page_with(blocks: Vec<Value>) -> Content {
    Content::Page(share_page("🌿", blocks))
}

pub fn page_item(title: &str, blocks: Vec<Value>) -> Item {
    Item::Page { title: title.into(), page: share_page("", blocks) }
}

pub fn file_item(title: &str, id: &str) -> Item {
    Item::File { title: title.into(), icon: String::new(), file: id.into() }
}

pub fn folder_with(items: Vec<Item>) -> Content {
    Content::Folder(Folder { icon: "📁".into(), items })
}

/// A paragraph whose one word links to `href`.
pub fn linked(href: &str) -> Value {
    json!({"type": "paragraph", "content": [{"type": "text", "text": "see", "marks": [{"type": "bold"}, {"type": "link", "attrs": {"href": href}}]}]})
}
