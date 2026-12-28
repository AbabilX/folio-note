use super::exif;
use super::pieces::{Piece, keep};
use super::source::Source;
use flate2::Crc;

const START: [u8; 8] = [0x89, b'P', b'N', b'G', b'\r', b'\n', 0x1a, b'\n'];

/// The parts that draw the picture, still or moving. Texts, times, hidden data
/// and parts nobody knows are left out.
const DRAWN: [&[u8; 4]; 18] = [
    b"IHDR", b"PLTE", b"IDAT", b"IEND", b"tRNS", b"cHRM", b"gAMA", b"iCCP", b"sBIT", b"sRGB", b"cICP", b"mDCV", b"cLLI", b"bKGD", b"pHYs", b"acTL", b"fcTL", b"fdAT",
];

pub fn clean(source: &mut Source) -> Option<Vec<Piece>> {
    if source.array::<8>()? != START {
        return None;
    }
    let (header, name) = next_part(source, exif::MAX_READ)?.head;
    if &name != b"IHDR" {
        return None;
    }
    let mut first = Vec::new();
    keep(&mut first, 0, header + 12 + 8);
    let mut kept = Vec::new();
    let mut way = 1;
    let mut has_picture = false;
    loop {
        let start = source.at;
        let Part { head: (length, name), body } = next_part(source, exif::MAX_READ)?;
        if DRAWN.contains(&&name) {
            keep(&mut kept, start, length + 12);
        } else if &name == b"eXIf" {
            way = exif::orientation(&body);
        } else if name[0].is_ascii_uppercase() {
            return None;
        }
        has_picture |= &name == b"IDAT";
        if &name == b"IEND" {
            break;
        }
    }
    // Before the pixels, where every reader looks for it.
    first.extend(exif::only_orientation(way).map(|tiff| Piece::Bytes(part(b"eXIf", &tiff))));
    first.append(&mut kept);
    has_picture.then_some(first)
}

struct Part {
    head: (u64, [u8; 4]),
    body: Vec<u8>,
}

fn next_part(source: &mut Source, keep: u64) -> Option<Part> {
    let length = u64::from(u32::from_be_bytes(source.array()?));
    let name: [u8; 4] = source.array()?;
    let wanted = if &name == b"eXIf" { keep } else { 0 };
    let body = source.read_start(length, wanted)?;
    source.skip(4)?;
    name.iter().all(u8::is_ascii_alphabetic).then_some(Part { head: (length, name), body })
}

fn part(name: &[u8; 4], body: &[u8]) -> Vec<u8> {
    let mut check = Crc::new();
    check.update(name);
    check.update(body);
    [&(body.len() as u32).to_be_bytes()[..], name, body, &check.sum().to_be_bytes()].concat()
}
