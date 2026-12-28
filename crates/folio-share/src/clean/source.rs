use std::fs::File;
use std::io::{BufReader, Read};
use std::path::Path;

/// A file read from front to back that knows where it is.
pub struct Source {
    reader: BufReader<File>,
    pub at: u64,
    pub length: u64,
}

impl Source {
    pub fn open(path: &Path) -> std::io::Result<Self> {
        let file = File::open(path)?;
        let length = file.metadata()?.len();
        Ok(Self { reader: BufReader::with_capacity(64 * 1024, file), at: 0, length })
    }

    pub fn left(&self) -> u64 {
        self.length.saturating_sub(self.at)
    }

    pub fn byte(&mut self) -> Option<u8> {
        self.array::<1>().map(|[byte]| byte)
    }

    pub fn array<const N: usize>(&mut self) -> Option<[u8; N]> {
        let mut bytes = [0; N];
        self.reader.read_exact(&mut bytes).ok()?;
        self.at += N as u64;
        Some(bytes)
    }

    /// Reads `length` bytes and keeps at most the first `keep` of them.
    pub fn read_start(&mut self, length: u64, keep: u64) -> Option<Vec<u8>> {
        let mut bytes = vec![0; usize::try_from(length.min(keep)).ok()?];
        if length > self.left() {
            return None;
        }
        self.reader.read_exact(&mut bytes).ok()?;
        self.at += bytes.len() as u64;
        self.skip(length - bytes.len() as u64)?;
        Some(bytes)
    }

    pub fn skip(&mut self, length: u64) -> Option<()> {
        if length > self.left() {
            return None;
        }
        self.reader.seek_relative(i64::try_from(length).ok()?).ok()?;
        self.at += length;
        Some(())
    }
}
