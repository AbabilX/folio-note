pub mod account;
pub mod app_info;
pub mod attachment_copy;
pub mod attachments;
pub mod backlinks;
pub mod databases;
pub mod essentials;
pub mod export;
mod export_name;
pub mod file_map;
mod mail_link_rule;
pub mod web_link;
mod web_link_rule;
mod headers;
pub mod nodes;
pub mod notes_version;
pub mod pages;
pub mod profile;
pub mod properties;
pub mod search;
pub mod spaces;
pub mod tasks;
pub mod templates;
pub mod trash;
pub mod versions;

use folio_store::Store;
use std::path::PathBuf;
use std::sync::{Mutex, MutexGuard};

pub struct Db(pub Mutex<Store>);

pub struct FilesDir(pub PathBuf);

pub fn lock(db: &Db) -> Result<MutexGuard<'_, Store>, String> {
    db.0.lock().map_err(|_| "database is busy, try again".to_string())
}
