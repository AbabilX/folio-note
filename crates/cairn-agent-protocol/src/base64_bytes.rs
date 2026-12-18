fn sextet(letter: u8) -> Option<u8> {
    match letter {
        b'A'..=b'Z' => Some(letter - b'A'),
        b'a'..=b'z' => Some(letter - b'a' + 26),
        b'0'..=b'9' => Some(letter - b'0' + 52),
        b'+' => Some(62),
        b'/' => Some(63),
        _ => None,
    }
}

pub fn decoded_len(data: &str) -> Option<usize> {
    let bytes = data.as_bytes();
    if bytes.is_empty() || bytes.len() % 4 != 0 {
        return None;
    }
    let padding = bytes.iter().rev().take_while(|letter| **letter == b'=').count();
    if padding > 2 {
        return None;
    }
    let body = &bytes[..bytes.len() - padding];
    if !body.iter().all(|letter| sextet(*letter).is_some()) {
        return None;
    }
    Some(bytes.len() / 4 * 3 - padding)
}

pub fn first_bytes(data: &str, count: usize) -> Vec<u8> {
    let mut bytes = Vec::new();
    for group in data.as_bytes().chunks(4).take(count.div_ceil(3)) {
        let values: Vec<u8> = group.iter().map_while(|letter| sextet(*letter)).collect();
        let joined = values.iter().fold(0u32, |all, value| (all << 6) | u32::from(*value)) << (6 * (4 - values.len()));
        let usable = values.len().saturating_sub(1);
        bytes.extend(joined.to_be_bytes()[1..=usable.min(3)].iter().copied());
    }
    bytes.truncate(count);
    bytes
}
