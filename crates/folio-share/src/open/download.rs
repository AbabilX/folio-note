use super::stranger_file::StrangerFile;
use crate::answer::{body, not_reached};
use crate::api::Api;
use crate::meter::Meter;
use crate::problem::Problem;
use crate::shared_file::sha256_of;
use std::fs::File;
use std::io::Read;
use std::path::{Path, PathBuf};

/// A folder for files on their way in. It goes away with everything in it,
/// whatever happens.
pub struct Waiting {
    dir: PathBuf,
}

impl Waiting {
    pub fn new(dir: PathBuf) -> std::io::Result<Self> {
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir)?;
        Ok(Self { dir })
    }

    pub fn path(&self, file: &StrangerFile) -> PathBuf {
        self.dir.join(&file.sha256)
    }
}

impl Drop for Waiting {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.dir);
    }
}

/// Fetches one file and checks that it is exactly the promised one.
pub fn download(api: &Api, file: &StrangerFile, to: &Path, meter: &Meter) -> Result<(), Problem> {
    let response = body(api.plain("GET", &file.url).call(), Some(meter)).map_err(|problem| match problem {
        // Said by the server of the files: the file is gone, not the link.
        Problem::NotFound | Problem::ServerError | Problem::NotAllowed => Problem::Damaged,
        other => other,
    })?;
    let mut target = File::create(to).map_err(|_| Problem::NotSaved)?;
    let mut bytes = meter.count(response.into_reader().take(file.size + 1));
    let size = std::io::copy(&mut bytes, &mut target).map_err(|_| not_reached(Some(meter)))?;
    drop(target);
    let hash = File::open(to).and_then(sha256_of).map_err(|_| Problem::NotSaved)?;
    if size == file.size && hash == file.sha256 { Ok(()) } else { Err(Problem::Damaged) }
}
