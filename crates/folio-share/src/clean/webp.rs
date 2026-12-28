use super::exif;
use super::pieces::{Piece, keep};
use super::source::Source;

const HAS_EXIF: u8 = 0x08;
const HAS_XMP: u8 = 0x04;
const HEAD: u64 = 12;

pub fn clean(source: &mut Source) -> Option<Vec<Piece>> {
    let riff: [u8; 4] = source.array()?;
    let size = u64::from(u32::from_le_bytes(source.array()?));
    let webp: [u8; 4] = source.array()?;
    let end = size.checked_add(8)?;
    if &riff != b"RIFF" || &webp != b"WEBP" || end > source.length {
        return None;
    }
    let mut kept = Vec::new();
    let mut extended: Option<Vec<u8>> = None;
    let mut way = 1;
    let mut has_picture = false;
    while source.at < end {
        let start = source.at;
        let name: [u8; 4] = source.array()?;
        let length = u64::from(u32::from_le_bytes(source.array()?));
        let is_read = matches!(&name, b"EXIF" | b"VP8X");
        let body = source.read_start(length, if is_read { exif::MAX_READ } else { 0 })?;
        // Parts have an even length. The last filler byte is sometimes missing.
        let filled = length % 2 == 1 && source.at < end;
        source.skip(u64::from(filled))?;
        if source.at > end {
            return None;
        }
        match &name {
            b"VP8X" if start == HEAD && length == 10 => extended = Some(body),
            b"VP8X" => return None,
            b"EXIF" => way = exif::orientation(body.strip_prefix(b"Exif\0\0").unwrap_or(&body)),
            b"VP8 " | b"VP8L" | b"ANMF" | b"ALPH" | b"ANIM" | b"ICCP" => {
                has_picture |= !matches!(&name, b"ALPH" | b"ANIM" | b"ICCP");
                keep(&mut kept, start, source.at - start);
                if length % 2 == 1 && !filled {
                    kept.push(Piece::Bytes(vec![0]));
                }
            }
            _ => {}
        }
    }
    has_picture.then(|| rebuilt(kept, extended, way))
}

fn rebuilt(mut kept: Vec<Piece>, extended: Option<Vec<u8>>, way: u16) -> Vec<Piece> {
    // Only the extended form has a place for hidden data.
    let hidden = extended.as_ref().and_then(|_| exif::only_orientation(way));
    let mut head = Vec::new();
    if let Some(mut body) = extended {
        body[0] &= !(HAS_EXIF | HAS_XMP);
        body[0] |= if hidden.is_some() { HAS_EXIF } else { 0 };
        head = part(b"VP8X", &body);
    }
    kept.extend(hidden.map(|tiff| Piece::Bytes(part(b"EXIF", &tiff))));
    let size = 4 + head.len() as u64 + super::total_size(&kept);
    let start = [b"RIFF", &(size as u32).to_le_bytes()[..], b"WEBP", &head].concat();
    let mut pieces = vec![Piece::Bytes(start)];
    pieces.append(&mut kept);
    pieces
}

fn part(name: &[u8; 4], body: &[u8]) -> Vec<u8> {
    [name, &(body.len() as u32).to_le_bytes()[..], body].concat()
}
