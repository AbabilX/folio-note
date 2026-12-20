use super::files::mime_for;
use super::read_attachment::{Image, Reply};

pub const MAX_IMAGE_BYTES: usize = 5 * 1024 * 1024;

fn be16(bytes: &[u8], at: usize) -> Option<u32> {
    Some(u16::from_be_bytes([*bytes.get(at)?, *bytes.get(at + 1)?]) as u32)
}

fn le_bytes(bytes: &[u8], at: usize, count: usize) -> Option<u32> {
    let part = bytes.get(at..at + count)?;
    Some(part.iter().rev().fold(0u32, |sum, byte| (sum << 8) | *byte as u32))
}

fn png_size(bytes: &[u8]) -> Option<(u32, u32)> {
    let signature = bytes.get(..8)? == [0x89, b'P', b'N', b'G', 0x0d, 0x0a, 0x1a, 0x0a];
    (signature && bytes.get(12..16)? == b"IHDR").then_some(())?;
    Some((be32(bytes, 16)?, be32(bytes, 20)?))
}

fn be32(bytes: &[u8], at: usize) -> Option<u32> {
    Some(u32::from_be_bytes(bytes.get(at..at + 4)?.try_into().ok()?))
}

fn gif_size(bytes: &[u8]) -> Option<(u32, u32)> {
    (bytes.get(..4)? == b"GIF8").then_some(())?;
    Some((le_bytes(bytes, 6, 2)?, le_bytes(bytes, 8, 2)?))
}

fn jpeg_size(bytes: &[u8]) -> Option<(u32, u32)> {
    (bytes.get(..2)? == [0xff, 0xd8]).then_some(())?;
    let mut at = 2;
    while *bytes.get(at)? == 0xff {
        let marker = *bytes.get(at + 1)?;
        if (0xc0..=0xcf).contains(&marker) && ![0xc4, 0xc8, 0xcc].contains(&marker) {
            return Some((be16(bytes, at + 7)?, be16(bytes, at + 5)?));
        }
        at += 2 + be16(bytes, at + 2)? as usize;
    }
    None
}

fn webp_size(bytes: &[u8]) -> Option<(u32, u32)> {
    (bytes.get(..4)? == b"RIFF" && bytes.get(8..12)? == b"WEBP").then_some(())?;
    match bytes.get(12..16)? {
        b"VP8X" => Some((le_bytes(bytes, 24, 3)? + 1, le_bytes(bytes, 27, 3)? + 1)),
        b"VP8L" => {
            let bits = le_bytes(bytes, 21, 4)?;
            Some(((bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1))
        }
        b"VP8 " => Some((le_bytes(bytes, 26, 2)? & 0x3fff, le_bytes(bytes, 28, 2)? & 0x3fff)),
        _ => None,
    }
}

fn size_for(mime: &str, bytes: &[u8]) -> Option<(u32, u32)> {
    match mime {
        "image/png" => png_size(bytes),
        "image/gif" => gif_size(bytes),
        "image/jpeg" => jpeg_size(bytes),
        _ => webp_size(bytes),
    }
}

fn looks_right(mime: &str, bytes: &[u8]) -> bool {
    match mime {
        "image/png" => bytes.starts_with(&[0x89, b'P', b'N', b'G']),
        "image/gif" => bytes.starts_with(b"GIF8"),
        "image/jpeg" => bytes.starts_with(&[0xff, 0xd8]),
        _ => bytes.get(..4) == Some(b"RIFF") && bytes.get(8..12) == Some(b"WEBP"),
    }
}

pub fn read(name: &str, bytes: Vec<u8>) -> Result<Reply, String> {
    let mime = mime_for(name);
    if !looks_right(mime, &bytes) {
        return Err(format!("\"{name}\" does not look like a {mime} image, so it was not sent"));
    }
    let dimensions = size_for(mime, &bytes).map(|(width, height)| format!(" · {width}x{height}")).unwrap_or_default();
    let text = format!("# {name}\nimage {mime} · {} bytes{dimensions}", bytes.len());
    Ok(Reply { text, image: Some(Image { bytes, mime }) })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_gif_size() {
        let bytes = b"GIF89a\x0a\x00\x14\x00rest";
        assert_eq!(gif_size(bytes), Some((10, 20)));
    }

    #[test]
    fn reads_jpeg_size_past_other_segments() {
        let bytes = [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0, 0, 0xff, 0xc0, 0x00, 0x0b, 8, 0x00, 0x30, 0x00, 0x40, 1, 0, 0, 0];
        assert_eq!(jpeg_size(&bytes), Some((64, 48)));
    }

    #[test]
    fn short_or_wrong_bytes_have_no_size() {
        assert_eq!(png_size(b"nope"), None);
        assert_eq!(jpeg_size(&[0xff, 0xd8, 0xff]), None);
        assert!(!looks_right("image/png", b"hello"));
    }
}
