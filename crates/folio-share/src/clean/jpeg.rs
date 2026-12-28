use super::exif;
use super::pieces::{Piece, keep};
use super::source::Source;

const START: [u8; 2] = [0xff, 0xd8];
const END: [u8; 2] = [0xff, 0xd9];
const EXIF: &[u8] = b"Exif\0\0";
const JFIF_LENGTH: usize = 12;

/// Keeps what draws the picture: its tables, frames and scans, the colour
/// profile, and Adobe's colour mark. Whatever follows the end of the picture (a
/// second picture, a short film) is dropped.
pub fn clean(source: &mut Source) -> Option<Vec<Piece>> {
    if source.array::<2>()? != START {
        return None;
    }
    let mut kept = Vec::new();
    let mut way = None;
    let mut has_picture = false;
    let mut marker = next_marker(source)?;
    while marker != 0xd9 {
        let start = source.at - 2;
        let length = u64::from(u16::from_be_bytes(source.array()?)).checked_sub(2)?;
        let is_drawn = matches!(marker, 0xc0..=0xcf | 0xda..=0xdf);
        if !is_drawn && !matches!(marker, 0xe0..=0xef | 0xfe) {
            return None;
        }
        let body = source.read_start(length, exif::MAX_READ)?;
        match marker {
            0xe0 if body.starts_with(b"JFIF\0") => kept.push(Piece::Bytes(plain_jfif(&body)?)),
            0xe1 if body.starts_with(EXIF) => way = way.or(Some(exif::orientation(&body[EXIF.len()..]))),
            0xe2 if body.starts_with(b"ICC_PROFILE\0") => keep(&mut kept, start, source.at - start),
            0xee if body.starts_with(b"Adobe") => keep(&mut kept, start, source.at - start),
            _ if is_drawn => keep(&mut kept, start, source.at - start),
            _ => {}
        }
        marker = if marker == 0xda {
            has_picture = true;
            let scan = source.at;
            let next = skip_scan(source)?;
            keep(&mut kept, scan, source.at - 2 - scan);
            next
        } else {
            next_marker(source)?
        };
    }
    let mut pieces = vec![Piece::Bytes(START.to_vec())];
    pieces.extend(exif::only_orientation(way.unwrap_or(1)).map(|tiff| Piece::Bytes(exif_segment(&tiff))));
    pieces.append(&mut kept);
    pieces.push(Piece::Bytes(END.to_vec()));
    has_picture.then_some(pieces)
}

fn next_marker(source: &mut Source) -> Option<u8> {
    if source.byte()? != 0xff {
        return None;
    }
    loop {
        let byte = source.byte()?;
        if byte != 0xff {
            return Some(byte);
        }
    }
}

/// Goes over the packed pixels to the marker after them. A picture that ends
/// too early has no such marker, so it is not sound.
fn skip_scan(source: &mut Source) -> Option<u8> {
    loop {
        while source.byte()? != 0xff {}
        let mut byte = source.byte()?;
        while byte == 0xff {
            byte = source.byte()?;
        }
        if !matches!(byte, 0 | 0xd0..=0xd7) {
            return Some(byte);
        }
    }
}

/// The JFIF part without the small preview it can hold.
fn plain_jfif(body: &[u8]) -> Option<Vec<u8>> {
    let mut segment = vec![0xff, 0xe0, 0, 16];
    segment.extend(body.get(..JFIF_LENGTH)?);
    segment.extend([0, 0]);
    Some(segment)
}

fn exif_segment(tiff: &[u8]) -> Vec<u8> {
    let length = u16::try_from(2 + EXIF.len() + tiff.len()).unwrap_or_default();
    [&[0xff, 0xe1], &length.to_be_bytes()[..], EXIF, tiff].concat()
}
