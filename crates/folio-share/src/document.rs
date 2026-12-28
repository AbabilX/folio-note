use crate::depth::{MAX_DEPTH, json_depth};
use crate::limits::{MAX_PACKED, MAX_UNPACKED};
use crate::page::SharePage;
use crate::problem::Problem;
use crate::shared_file::SharedFile;
use flate2::Compression;
use flate2::write::GzEncoder;
use serde_json::{Map, Value, json};
use std::collections::BTreeMap;
use std::io::Write;

/// The newest form of a page that this app can write and read.
pub const FORMAT: u64 = 1;

/// Where the server put one file.
pub struct Place {
    pub id: String,
    pub url: String,
}

/// Each file's place, by its hash.
pub type Places = BTreeMap<String, Place>;

/// The document of `FOLIO_SHARE.md`, section 4, as packed JSON.
pub fn packed(title: &str, page: &SharePage, files: &[SharedFile], places: &Places) -> Result<Vec<u8>, Problem> {
    let mut page = page.clone();
    page.swap_files(|id| files.iter().find(|file| file.local_id == id).map(SharedFile::facts));
    let mut attachments = Map::new();
    for file in files {
        let Some(place) = places.get(&file.sha256) else { continue };
        let about = json!({"url": place.url, "name": file.name, "mime": file.mime, "size": file.size, "sha256": file.sha256, "kind": file.kind});
        attachments.insert(file.sha256.clone(), about);
    }
    let ids: Vec<&str> = places.values().map(|place| place.id.as_str()).collect();
    let document = json!({"v": 1, "kind": "folio", "format": FORMAT, "live": false, "title": title, "files": ids, "page": page, "attachments": attachments});
    pack(&document)
}

fn pack(document: &Value) -> Result<Vec<u8>, Problem> {
    let text = serde_json::to_vec(document).map_err(|_| Problem::InvalidDocument)?;
    if text.len() as u64 > MAX_UNPACKED {
        return Err(Problem::PageTooLarge);
    }
    if json_depth(&text) > MAX_DEPTH {
        return Err(Problem::PageTooDeep);
    }
    let mut packer = GzEncoder::new(Vec::new(), Compression::default());
    let packed = packer.write_all(&text).and_then(|()| packer.finish()).map_err(|_| Problem::InvalidDocument)?;
    if packed.len() as u64 > MAX_PACKED { Err(Problem::PageTooLarge) } else { Ok(packed) }
}
