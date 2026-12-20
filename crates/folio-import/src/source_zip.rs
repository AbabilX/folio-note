use crate::Result;
use crate::limits::{Accepted, Limits, read_capped};
use crate::source::Source;
use std::collections::HashMap;
use std::fs::File;
use std::path::Path;
use zip::ZipArchive;

pub struct ZipSource {
    archive: ZipArchive<File>,
    paths: Vec<String>,
    index_of: HashMap<String, usize>,
    skipped: usize,
    limits: Limits,
    budget: u64,
}

fn damaged() -> String {
    "this zip is damaged".to_string()
}

fn shared_top_folder(paths: &[String]) -> Option<String> {
    let first = paths.first()?.split_once('/')?.0;
    let prefix = format!("{first}/");
    paths.iter().all(|path| path.starts_with(&prefix)).then_some(prefix)
}

impl ZipSource {
    pub fn open(path: &Path, limits: &Limits) -> Result<Self> {
        let file = File::open(path).map_err(|error| format!("could not open the zip: {error}"))?;
        let mut archive = ZipArchive::new(file).map_err(|_| "this is not a zip file".to_string())?;
        if archive.len() > limits.max_entries {
            return Err(format!("this import holds more than {} items", limits.max_entries));
        }
        let mut accepted = Accepted::default();
        let mut index_of = HashMap::new();
        for index in 0..archive.len() {
            let entry = archive.by_index_raw(index).map_err(|_| damaged())?;
            let name = entry.name().map_err(|_| damaged())?.into_owned();
            if entry.enclosed_name().is_none() {
                return Err("this import holds an unsafe file path".to_string());
            }
            if entry.is_dir() {
                continue;
            }
            if entry.is_symlink() {
                accepted.skipped += 1;
                continue;
            }
            if let Some(clean) = accepted.consider(&name, entry.size(), limits)? {
                index_of.insert(clean, index);
            }
        }
        let mut source = ZipSource { archive, paths: accepted.paths, index_of, skipped: accepted.skipped, limits: *limits, budget: limits.max_total };
        source.drop_shared_top_folder();
        Ok(source)
    }

    #[cfg(test)]
    pub fn set_read_budget(&mut self, bytes: u64) {
        self.budget = bytes;
    }

    fn drop_shared_top_folder(&mut self) {
        let Some(prefix) = shared_top_folder(&self.paths) else { return };
        let strip = |path: &String| path[prefix.len()..].to_string();
        self.paths = self.paths.iter().map(strip).collect();
        self.index_of = self.index_of.iter().map(|(path, index)| (strip(path), *index)).collect();
    }
}

impl Source for ZipSource {
    fn paths(&self) -> &[String] {
        &self.paths
    }

    fn skipped(&self) -> usize {
        self.skipped
    }

    fn read(&mut self, path: &str) -> Result<Vec<u8>> {
        let index = *self.index_of.get(path).ok_or("file not found in the zip")?;
        let entry = self.archive.by_index(index).map_err(|_| damaged())?;
        read_capped(entry, &self.limits, &mut self.budget)
    }
}
