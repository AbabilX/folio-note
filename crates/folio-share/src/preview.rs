use crate::content::Content;
use crate::limits::{MAX_FILE, MAX_FILES};
use crate::problem::Problem;
use crate::shared_file::local_files;
use folio_store::Store;
use serde::Serialize;
use std::path::Path;
use std::sync::Mutex;

#[derive(Debug, PartialEq, Eq, Serialize)]
pub struct TooLarge {
    pub name: String,
    pub size: u64,
}

/// What would be sent, told before anything is.
#[derive(Debug, PartialEq, Eq, Serialize)]
pub struct Preview {
    pub files: usize,
    pub bytes: u64,
    /// Files over the limit of one file, by name.
    pub too_large: Vec<TooLarge>,
    pub too_many: bool,
    /// Each file is fine, but not all of them together.
    pub too_much: bool,
}

pub fn preview(store: &Mutex<Store>, files_dir: &Path, content: &Content) -> Result<Preview, Problem> {
    content.check_items()?;
    let files = local_files(store, files_dir, &content.file_ids())?;
    let bytes = files.iter().map(|file| file.size as u64).sum();
    let too_large: Vec<TooLarge> = files.iter().filter(|file| file.size as u64 > MAX_FILE).map(|file| TooLarge { name: file.name.clone(), size: file.size as u64 }).collect();
    Ok(Preview { files: files.len(), bytes, too_much: too_large.is_empty() && bytes > content.files_limit(), too_large, too_many: files.len() > MAX_FILES })
}
