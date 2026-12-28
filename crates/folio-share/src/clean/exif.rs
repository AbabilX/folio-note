/// Hidden data is read up to here. The way up is always near the start.
pub const MAX_READ: u64 = 64 * 1024;

const ORIENTATION: u16 = 0x0112;
const SHORT: u16 = 3;
const UPRIGHT: u16 = 1;

/// Which way up the picture is, 1 to 8. Anything unclear counts as upright.
pub fn orientation(tiff: &[u8]) -> u16 {
    find_orientation(tiff).filter(|way| (1..=8).contains(way)).unwrap_or(UPRIGHT)
}

fn find_orientation(tiff: &[u8]) -> Option<u16> {
    let big = match tiff.get(..4)? {
        b"II*\0" => false,
        b"MM\0*" => true,
        _ => return None,
    };
    let two = |at: usize| tiff.get(at..at.checked_add(2)?)?.try_into().ok().map(|pair| if big { u16::from_be_bytes(pair) } else { u16::from_le_bytes(pair) });
    let four = |at: usize| tiff.get(at..at.checked_add(4)?)?.try_into().ok().map(|four| if big { u32::from_be_bytes(four) } else { u32::from_le_bytes(four) });
    let list = usize::try_from(four(4)?).ok()?;
    let count = usize::from(two(list)?);
    let entries = (0..count).map_while(|index| list.checked_add(2 + index * 12));
    let entry = entries.into_iter().find(|entry| two(*entry) == Some(ORIENTATION))?;
    (two(entry + 2)? == SHORT).then(|| two(entry + 8))?
}

/// The smallest hidden data that says which way up the picture is, and nothing
/// else. None when it is upright anyway.
pub fn only_orientation(way: u16) -> Option<Vec<u8>> {
    if way == UPRIGHT {
        return None;
    }
    let mut tiff = b"II*\0\x08\0\0\0\x01\0".to_vec();
    tiff.extend(ORIENTATION.to_le_bytes());
    tiff.extend(SHORT.to_le_bytes());
    tiff.extend(1u32.to_le_bytes());
    tiff.extend(way.to_le_bytes());
    tiff.extend([0; 6]);
    Some(tiff)
}
