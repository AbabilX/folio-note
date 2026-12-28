use crate::api::Api;
use crate::limits::{MAX_ALL_FILES, MAX_FILE, MAX_FILES};
use crate::problem::Problem;
use serde::Deserialize;
use std::collections::BTreeMap;

/// What the document says about one of its files. Nothing here is believed
/// until the file has arrived.
#[derive(Clone, Debug, Deserialize)]
pub struct StrangerFile {
    pub url: String,
    #[serde(default)]
    pub name: String,
    #[serde(default)]
    pub mime: String,
    pub size: u64,
    pub sha256: String,
}

pub type StrangerFiles = BTreeMap<String, StrangerFile>;

fn is_hash(text: &str) -> bool {
    text.len() == 64 && text.bytes().all(|byte| matches!(byte, b'0'..=b'9' | b'a'..=b'f'))
}

/// Refuses the whole page when one file points elsewhere or is too large.
pub fn check(api: &Api, files: &StrangerFiles) -> Result<(), Problem> {
    let sound = files.values().all(|file| api.is_file_address(&file.url) && is_hash(&file.sha256) && file.size <= MAX_FILE);
    if !sound {
        return Err(Problem::Damaged);
    }
    let total: u64 = files.values().map(|file| file.size).sum();
    if files.len() > MAX_FILES || total > MAX_ALL_FILES { Err(Problem::Damaged) } else { Ok(()) }
}
