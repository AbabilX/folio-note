use crate::clean::{self, Piece, PictureType};
use std::path::Path;

/// A type the server never shows in a page, only offers as a download.
pub const PLAIN_FILE: &str = "application/octet-stream";

/// The types the server shows in a page, by the ending the app goes by.
const SHOWN: [(&str, &str); 13] = [
    ("gif", "image/gif"),
    ("avif", "image/avif"),
    ("mp4", "video/mp4"),
    ("m4v", "video/mp4"),
    ("webm", "video/webm"),
    ("mov", "video/quicktime"),
    ("mp3", "audio/mpeg"),
    ("m4a", "audio/mp4"),
    ("ogg", "audio/ogg"),
    ("oga", "audio/ogg"),
    ("wav", "audio/wav"),
    ("weba", "audio/webm"),
    ("pdf", "application/pdf"),
];

/// What to send of a file: its type and the pieces of it.
pub struct Outgoing {
    pub mime: &'static str,
    pub pieces: Vec<Piece>,
}

pub fn outgoing(path: &Path, name: &str) -> std::io::Result<Outgoing> {
    let whole = || -> std::io::Result<Vec<Piece>> { Ok(vec![Piece::Part { start: 0, length: std::fs::metadata(path)?.len() }]) };
    if let Some(kind) = PictureType::of(path)? {
        return Ok(match clean::clean(path, kind)? {
            Some(pieces) => Outgoing { mime: kind.mime(), pieces },
            None => Outgoing { mime: PLAIN_FILE, pieces: whole()? },
        });
    }
    let ending = name.rsplit_once('.').map(|(_, ending)| ending.to_ascii_lowercase()).unwrap_or_default();
    let mime = SHOWN.iter().find(|(known, _)| *known == ending).map_or(PLAIN_FILE, |(_, mime)| *mime);
    Ok(Outgoing { mime, pieces: whole()? })
}
