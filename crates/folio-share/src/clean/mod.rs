//! Takes the hidden data (place, camera, comments, old previews) out of a
//! picture without touching its pixels: only the parts that a viewer needs are
//! kept. The file on disk never changes; the result is a list of pieces of it.
mod exif;
mod jpeg;
mod pieces;
mod png;
mod source;
mod webp;

#[cfg(test)]
mod tests;

pub use pieces::{Piece, PieceReader, total_size};

use source::Source;
use std::fs::File;
use std::io::Read;
use std::path::Path;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum PictureType {
    Jpeg,
    Png,
    Webp,
}

impl PictureType {
    pub fn mime(self) -> &'static str {
        match self {
            Self::Jpeg => "image/jpeg",
            Self::Png => "image/png",
            Self::Webp => "image/webp",
        }
    }

    /// The type by its first bytes, whatever the file calls itself.
    pub fn of(path: &Path) -> std::io::Result<Option<Self>> {
        let mut start = Vec::new();
        File::open(path)?.take(12).read_to_end(&mut start)?;
        Ok(match start.as_slice() {
            [0xff, 0xd8, 0xff, ..] => Some(Self::Jpeg),
            [0x89, b'P', b'N', b'G', ..] => Some(Self::Png),
            [b'R', b'I', b'F', b'F', _, _, _, _, b'W', b'E', b'B', b'P'] => Some(Self::Webp),
            _ => None,
        })
    }
}

/// The pieces to send, or None when the file is not a sound picture of its type.
pub fn clean(path: &Path, kind: PictureType) -> std::io::Result<Option<Vec<Piece>>> {
    let mut source = Source::open(path)?;
    Ok(match kind {
        PictureType::Jpeg => jpeg::clean(&mut source),
        PictureType::Png => png::clean(&mut source),
        PictureType::Webp => webp::clean(&mut source),
    })
}
