mod front_matter;
mod job;
mod job_files;
mod job_pages;
mod limits;
mod link_parse;
mod links;
mod names;
mod paths;
mod plan;
mod resolve;
mod source;
mod source_dir;
mod source_zip;

#[cfg(test)]
mod tests;

use folio_store::Store;
use limits::Limits;
use serde::Serialize;
use source::Source;
use std::path::Path;
use std::sync::Mutex;

pub type Result<T> = std::result::Result<T, String>;

pub struct ImportTarget {
    pub space_id: Option<i64>,
    pub new_space_name: String,
}

#[derive(Debug, Default, Clone, Serialize)]
pub struct ImportSummary {
    pub space_id: i64,
    pub pages: usize,
    pub files: usize,
    pub links_resolved: usize,
    pub links_unresolved: usize,
    pub skipped: usize,
}

#[derive(Debug, Clone, Serialize)]
pub struct Progress {
    pub done: usize,
    pub total: usize,
}

pub type ProgressFn<'a> = &'a mut dyn FnMut(Progress);

fn is_zip(path: &Path) -> bool {
    path.extension().is_some_and(|extension| extension.eq_ignore_ascii_case("zip"))
}

fn open_source(path: &Path) -> Result<Box<dyn Source>> {
    let metadata = std::fs::symlink_metadata(path).map_err(|error| format!("could not open it: {error}"))?;
    if metadata.is_dir() {
        return Ok(Box::new(source_dir::DirSource::open(path, &Limits::DEFAULT)?));
    }
    if !metadata.is_file() {
        return Err("pick a folder, a .zip or a .md file".to_string());
    }
    if is_zip(path) {
        return Ok(Box::new(source_zip::ZipSource::open(path, &Limits::DEFAULT)?));
    }
    if path.to_str().is_some_and(names::is_markdown) {
        return Ok(Box::new(source_dir::DirSource::single_file(path, &Limits::DEFAULT)?));
    }
    Err("pick a folder, a .zip or a .md file".to_string())
}

pub fn import_path(store: &Mutex<Store>, files_dir: &Path, source_path: &Path, target: &ImportTarget, progress: ProgressFn) -> Result<ImportSummary> {
    let mut source = open_source(source_path)?;
    let mut job = job::Job::start(store, files_dir, target)?;
    match job.run(source.as_mut(), progress) {
        Ok(summary) => Ok(summary),
        Err(error) => {
            job.undo();
            Err(error)
        }
    }
}
