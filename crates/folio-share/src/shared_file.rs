use crate::clean::{Piece, PieceReader, total_size};
use crate::file_type::{PLAIN_FILE, outgoing};
use crate::content::Content;
use crate::limits::{MAX_FILE, MAX_FILES};
use crate::meter::Meter;
use crate::page::FileFacts;
use crate::problem::Problem;
use folio_store::{Attachment, Store};
use sha2::{Digest, Sha256};
use std::collections::BTreeSet;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

/// A file of the page as it is sent: without hidden data, with its new hash.
pub struct SharedFile {
    pub local_id: String,
    pub path: PathBuf,
    pub pieces: Vec<Piece>,
    pub sha256: String,
    pub name: String,
    pub mime: &'static str,
    pub kind: String,
    pub size: u64,
}

pub fn lock(store: &Mutex<Store>) -> Result<std::sync::MutexGuard<'_, Store>, Problem> {
    store.lock().map_err(|_| Problem::Busy)
}

/// The files that are really here. A lost or empty file is shown as missing in
/// the app, and on the web too.
pub fn local_files(store: &Mutex<Store>, files_dir: &Path, ids: &BTreeSet<String>) -> Result<Vec<Attachment>, Problem> {
    let store = lock(store)?;
    let found = ids.iter().filter_map(|id| store.get_attachment(id, files_dir).ok());
    Ok(found.filter_map(|file| {
        let size = std::fs::metadata(&file.path).ok()?.len();
        (size > 0).then_some(Attachment { size: size as i64, ..file })
    }).collect())
}

pub fn sha256_of(mut reader: impl Read) -> std::io::Result<String> {
    let mut hash = Sha256::new();
    std::io::copy(&mut reader, &mut hash)?;
    Ok(hash.finalize().iter().map(|byte| format!("{byte:02x}")).collect())
}

/// Reads each file once, a piece at a time, and never keeps one in memory.
pub fn prepare(files: Vec<Attachment>, content: &Content, meter: &Meter) -> Result<Vec<SharedFile>, Problem> {
    let mut ready = Vec::new();
    for file in files {
        if meter.is_cancelled() {
            return Err(Problem::Cancelled);
        }
        ready.push(prepare_one(file).map_err(|_| Problem::FileUnreadable)?);
    }
    let total: u64 = ready.iter().map(|file| file.size).sum();
    if ready.iter().any(|file| file.size > MAX_FILE) {
        return Err(Problem::FilesTooLarge);
    }
    if total > content.files_limit() {
        return Err(content.too_large_together());
    }
    if ready.len() > MAX_FILES { Err(Problem::TooManyFiles) } else { Ok(ready) }
}

fn prepare_one(file: Attachment) -> std::io::Result<SharedFile> {
    let path = PathBuf::from(&file.path);
    let sent = outgoing(&path, &file.name)?;
    let sha256 = sha256_of(PieceReader::open(&path, &sent.pieces)?)?;
    let is_broken_picture = file.kind == "image" && sent.mime == PLAIN_FILE;
    let kind = if is_broken_picture { "other".to_string() } else { file.kind };
    Ok(SharedFile { local_id: file.id, size: total_size(&sent.pieces), path, pieces: sent.pieces, sha256, name: file.name, mime: sent.mime, kind })
}

impl SharedFile {
    /// Its id on the web is the hash of what is sent, never the local one.
    pub fn facts(&self) -> FileFacts {
        FileFacts { id: self.sha256.clone(), name: self.name.clone(), mime: self.mime.to_string(), size: self.size, kind: self.kind.clone() }
    }
}
