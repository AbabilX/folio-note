use super::download::{Waiting, download};
use super::look::Opened;
use super::stranger_file::StrangerFile;
use crate::api::Api;
use crate::meter::Meter;
use crate::page::{FileFacts, SharePage};
use crate::problem::Problem;
use crate::shared_file::lock;
use folio_store::{Attachment, Node, Store};
use std::collections::BTreeMap;
use std::path::Path;
use std::sync::Mutex;

const WAITING_FOLDER: &str = "opening-shared";

/// Where a shared page is saved.
pub struct Target<'a> {
    pub store: &'a Mutex<Store>,
    pub files_dir: &'a Path,
    pub space_id: i64,
}

/// Fetches the files and makes one new page: all of it, or nothing. `page` is
/// the page of `opened` after the editor cleaned it.
pub fn save_opened(api: &Api, opened: &Opened, page: &SharePage, target: &Target, meter: &Meter) -> Result<Node, Problem> {
    let used = page.file_ids();
    let files: Vec<(&String, &StrangerFile)> = opened.files.iter().filter(|(id, _)| used.contains(*id)).collect();
    meter.expect(files.iter().map(|(_, file)| file.size).sum());
    let waiting = Waiting::new(target.files_dir.join(WAITING_FOLDER)).map_err(|_| Problem::NotSaved)?;
    for (_, file) in &files {
        download(api, file, &waiting.path(file), meter)?;
    }
    if meter.is_cancelled() {
        return Err(Problem::Cancelled);
    }
    let store = lock(target.store)?;
    let saved = store.in_one_write(|| write_all(&store, target, &opened.title, page, &files, &waiting));
    // Removes the files of a page that was not saved, and only the marks of one that was.
    let _ = store.settle_unsaved_files(target.files_dir);
    saved.map_err(|_| Problem::NotSaved)
}

fn write_all(store: &Store, target: &Target, title: &str, page: &SharePage, files: &[(&String, &StrangerFile)], waiting: &Waiting) -> Result<Node, String> {
    let mut stored = BTreeMap::new();
    for (id, file) in files {
        let bytes = std::fs::read(waiting.path(file)).map_err(|error| error.to_string())?;
        stored.insert(id.as_str(), store.save_attachment(&bytes, &file.name, &file.mime, target.files_dir)?);
    }
    let mut page = page.clone();
    page.swap_files(|id| stored.get(id).map(facts));
    let node = store.create_node(target.space_id, None, "page", title, None)?;
    // An icon this version does not know is left out, the page is kept.
    let _ = store.rename_node(node.id, title, &page.icon);
    store.save_page(node.id, &page.doc.to_string())?;
    store.set_layout(node.id, &page.layout.to_string())
}

fn facts(file: &Attachment) -> FileFacts {
    FileFacts { id: file.id.clone(), name: file.name.clone(), mime: file.mime.clone(), size: file.size as u64, kind: file.kind.clone() }
}
