use std::fs::File;
use std::io::{Read, Seek, SeekFrom};
use std::path::Path;

/// One part of what is sent: new bytes, or a stretch of the file on disk.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Piece {
    Bytes(Vec<u8>),
    Part { start: u64, length: u64 },
}

impl Piece {
    fn size(&self) -> u64 {
        match self {
            Self::Bytes(bytes) => bytes.len() as u64,
            Self::Part { length, .. } => *length,
        }
    }
}

pub fn total_size(pieces: &[Piece]) -> u64 {
    pieces.iter().map(Piece::size).sum()
}

/// Adds a stretch of the file, as one with the stretch right before it.
pub fn keep(pieces: &mut Vec<Piece>, start: u64, length: u64) {
    if let Some(Piece::Part { start: before, length: size }) = pieces.last_mut()
        && *before + *size == start
    {
        *size += length;
        return;
    }
    pieces.push(Piece::Part { start, length });
}

/// Reads the pieces as if they were one file.
pub struct PieceReader<'a> {
    file: File,
    pieces: std::slice::Iter<'a, Piece>,
    bytes: &'a [u8],
    left_in_file: u64,
}

impl<'a> PieceReader<'a> {
    pub fn open(path: &Path, pieces: &'a [Piece]) -> std::io::Result<Self> {
        Ok(Self { file: File::open(path)?, pieces: pieces.iter(), bytes: &[], left_in_file: 0 })
    }
}

impl Read for PieceReader<'_> {
    fn read(&mut self, buffer: &mut [u8]) -> std::io::Result<usize> {
        loop {
            if buffer.is_empty() {
                return Ok(0);
            }
            if !self.bytes.is_empty() {
                return self.bytes.read(buffer);
            }
            if self.left_in_file > 0 {
                let read = (&mut self.file).take(self.left_in_file).read(buffer)?;
                if read == 0 {
                    return Err(std::io::ErrorKind::UnexpectedEof.into());
                }
                self.left_in_file -= read as u64;
                return Ok(read);
            }
            match self.pieces.next() {
                None => return Ok(0),
                Some(Piece::Bytes(bytes)) => self.bytes = bytes,
                Some(Piece::Part { start, length }) => {
                    self.file.seek(SeekFrom::Start(*start))?;
                    self.left_in_file = *length;
                }
            }
        }
    }
}
