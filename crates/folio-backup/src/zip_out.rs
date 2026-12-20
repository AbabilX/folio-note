use crate::{Result, io_error};
use std::fs::File;
use std::path::{Path, PathBuf};
use zip::CompressionMethod;
use zip::ZipWriter;
use zip::write::SimpleFileOptions;

const FOUR_GIB: u64 = u32::MAX as u64;

pub struct ZipOut {
    writer: ZipWriter<File>,
    partial: PathBuf,
    target: PathBuf,
}

fn zip_error(error: zip::result::ZipError) -> String {
    format!("could not write the zip: {error}")
}

impl ZipOut {
    pub fn create(target: &Path) -> Result<Self> {
        let mut partial = target.as_os_str().to_owned();
        partial.push(".partial");
        let partial = PathBuf::from(partial);
        let file = File::create(&partial).map_err(|error| io_error("create the zip", error))?;
        Ok(Self { writer: ZipWriter::new(file), partial, target: target.to_path_buf() })
    }

    pub fn add_file(&mut self, entry_name: &str, source: &Path) -> Result<()> {
        let mut file = File::open(source).map_err(|error| io_error("read a file", error))?;
        let size = file.metadata().map(|meta| meta.len()).unwrap_or(0);
        let options = SimpleFileOptions::default().compression_method(CompressionMethod::Deflated).large_file(size > FOUR_GIB);
        self.writer.start_file(entry_name, options).map_err(zip_error)?;
        std::io::copy(&mut file, &mut self.writer).map_err(|error| io_error("write the zip", error))?;
        Ok(())
    }

    pub fn add_bytes(&mut self, entry_name: &str, bytes: &[u8]) -> Result<()> {
        use std::io::Write;
        let options = SimpleFileOptions::default().compression_method(CompressionMethod::Deflated);
        self.writer.start_file(entry_name, options).map_err(zip_error)?;
        self.writer.write_all(bytes).map_err(|error| io_error("write the zip", error))
    }

    pub fn add_folder(&mut self, entry_name: &str) -> Result<()> {
        let options = SimpleFileOptions::default();
        self.writer.add_directory(entry_name, options).map_err(zip_error)
    }

    pub fn finish(self) -> Result<()> {
        self.writer.finish().map_err(zip_error)?;
        std::fs::rename(&self.partial, &self.target).map_err(|error| io_error("save the zip", error))
    }

    pub fn abandon(self) {
        drop(self.writer);
        let _ = std::fs::remove_file(&self.partial);
    }
}
