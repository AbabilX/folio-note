use super::download::{Waiting, download};
use super::look::Opened;
use super::stranger_file::StrangerFile;
use super::write::write_all;
use crate::api::Api;
use crate::content::Content;
use crate::meter::Meter;
use crate::problem::Problem;
use crate::shared_file::lock;
use folio_store::{Node, Store};
use std::path::Path;
use std::sync::Mutex;

const WAITING_FOLDER: &str = "opening-shared";

/// Where a shared page or folder is saved.
pub struct Target<'a> {
    pub store: &'a Mutex<Store>,
    pub files_dir: &'a Path,
    pub space_id: i64,
}

/// What is about to be written.
pub(super) struct Arrived<'a> {
    pub title: &'a str,
    pub content: &'a Content,
    pub files: Vec<(&'a String, &'a StrangerFile)>,
    pub waiting: Waiting,
}

/// Fetches the files and makes one new page or folder: all of it, or nothing.
/// `content` is the one of `opened` after the editor cleaned it.
pub fn save_opened(api: &Api, opened: &Opened, content: &Content, target: &Target, meter: &Meter) -> Result<Node, Problem> {
    check_again(opened, content)?;
    // Only files that were looked at, so their limits hold for what is saved.
    let used = content.file_ids();
    let files: Vec<(&String, &StrangerFile)> = opened.files.iter().filter(|(id, _)| used.contains(*id)).collect();
    meter.expect(files.iter().map(|(_, file)| file.size).sum());
    let waiting = Waiting::new(target.files_dir.join(WAITING_FOLDER)).map_err(|_| Problem::NotSaved)?;
    for (_, file) in &files {
        download(api, file, &waiting.path(file), meter)?;
    }
    if meter.is_cancelled() {
        return Err(Problem::Cancelled);
    }
    let arrived = Arrived { title: &opened.title, content, files, waiting };
    let store = lock(target.store)?;
    let saved = store.in_one_write(|| write_all(&store, target, &arrived));
    // Removes the files of a page that was not saved, and only the marks of one that was.
    let _ = store.settle_unsaved_files(target.files_dir);
    saved.map_err(|_| Problem::NotSaved)
}

/// The content comes back from the web page: a page stays a page, and a folder
/// keeps to its number of items.
fn check_again(opened: &Opened, content: &Content) -> Result<(), Problem> {
    if content.node_kind() != opened.content.node_kind() {
        return Err(Problem::InvalidDocument);
    }
    content.check_items()
}
