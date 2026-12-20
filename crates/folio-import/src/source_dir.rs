use crate::Result;
use crate::limits::{Accepted, Limits, read_capped};
use crate::source::Source;
use std::fs;
use std::path::{Path, PathBuf};

pub struct DirSource {
    root: PathBuf,
    paths: Vec<String>,
    skipped: usize,
    limits: Limits,
    budget: u64,
}

fn io_error(error: std::io::Error) -> String {
    format!("could not read the folder: {error}")
}

fn walk(root: &Path, limits: &Limits) -> Result<Accepted> {
    let mut accepted = Accepted::default();
    let mut pending = vec![String::new()];
    while let Some(relative) = pending.pop() {
        for entry in fs::read_dir(root.join(&relative)).map_err(io_error)? {
            accepted.count_entry(limits)?;
            let entry = entry.map_err(io_error)?;
            let Some(name) = entry.file_name().to_str().map(str::to_string) else {
                accepted.skipped += 1;
                continue;
            };
            if name.starts_with('.') {
                continue;
            }
            let path = if relative.is_empty() { name } else { format!("{relative}/{name}") };
            let kind = entry.file_type().map_err(io_error)?;
            if kind.is_symlink() {
                accepted.skipped += 1;
            } else if kind.is_dir() {
                pending.push(path);
            } else if kind.is_file() {
                accepted.consider(&path, entry.metadata().map_err(io_error)?.len(), limits)?;
            }
        }
    }
    Ok(accepted)
}

impl DirSource {
    pub fn open(root: &Path, limits: &Limits) -> Result<Self> {
        let accepted = walk(root, limits)?;
        Ok(DirSource { root: root.to_path_buf(), paths: accepted.paths, skipped: accepted.skipped, limits: *limits, budget: limits.max_total })
    }

    pub fn single_file(file: &Path, limits: &Limits) -> Result<Self> {
        let name = file.file_name().and_then(|name| name.to_str()).ok_or("this file name cannot be read")?;
        let root = file.parent().ok_or("this file cannot be read")?;
        let size = fs::metadata(file).map_err(io_error)?.len();
        let mut accepted = Accepted::default();
        accepted.consider(name.trim_start_matches('.'), size, limits)?;
        let paths = accepted.paths.iter().map(|_| name.to_string()).collect();
        Ok(DirSource { root: root.to_path_buf(), paths, skipped: accepted.skipped, limits: *limits, budget: limits.max_total })
    }
}

impl Source for DirSource {
    fn paths(&self) -> &[String] {
        &self.paths
    }

    fn skipped(&self) -> usize {
        self.skipped
    }

    fn read(&mut self, path: &str) -> Result<Vec<u8>> {
        let full = self.root.join(path);
        let metadata = fs::symlink_metadata(&full).map_err(io_error)?;
        if !metadata.is_file() {
            return Err("this import changed while it was read".to_string());
        }
        read_capped(fs::File::open(full).map_err(io_error)?, &self.limits, &mut self.budget)
    }
}
