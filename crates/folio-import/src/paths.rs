const MAX_PATH_PARTS: usize = 64;

#[derive(Debug, PartialEq)]
pub enum PathCheck {
    Ok(String),
    Hidden,
    Bad,
}

fn is_hidden(part: &str) -> bool {
    part.starts_with('.') || part == "__MACOSX"
}

fn has_drive_letter(raw: &str) -> bool {
    let bytes = raw.as_bytes();
    bytes.len() >= 2 && bytes[0].is_ascii_alphabetic() && bytes[1] == b':'
}

pub fn check_path(raw: &str) -> PathCheck {
    let unsafe_text = raw.starts_with('/') || raw.contains('\\') || raw.contains('\0') || has_drive_letter(raw);
    let parts: Vec<&str> = raw.split('/').filter(|part| !part.is_empty() && *part != ".").collect();
    if unsafe_text || parts.is_empty() || parts.len() > MAX_PATH_PARTS || parts.contains(&"..") {
        return PathCheck::Bad;
    }
    if parts.iter().any(|part| is_hidden(part)) {
        return PathCheck::Hidden;
    }
    PathCheck::Ok(parts.join("/"))
}

pub fn parent_dir(path: &str) -> &str {
    path.rsplit_once('/').map(|(dir, _)| dir).unwrap_or("")
}

pub fn file_name(path: &str) -> &str {
    path.rsplit_once('/').map(|(_, name)| name).unwrap_or(path)
}

pub fn join_relative(base_dir: &str, link: &str) -> Option<String> {
    let mut parts: Vec<&str> = base_dir.split('/').filter(|part| !part.is_empty()).collect();
    for part in link.split('/') {
        match part {
            "" | "." => {}
            ".." => {
                parts.pop()?;
            }
            name => parts.push(name),
        }
    }
    (!parts.is_empty()).then(|| parts.join("/"))
}

fn hex_value(byte: u8) -> Option<u8> {
    (byte as char).to_digit(16).map(|digit| digit as u8)
}

pub fn percent_decode(text: &str) -> String {
    let bytes = text.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut index = 0;
    while index < bytes.len() {
        let pair = bytes.get(index + 1).copied().and_then(hex_value).zip(bytes.get(index + 2).copied().and_then(hex_value));
        match (bytes[index], pair) {
            (b'%', Some((high, low))) => {
                out.push(high * 16 + low);
                index += 3;
            }
            (byte, _) => {
                out.push(byte);
                index += 1;
            }
        }
    }
    String::from_utf8_lossy(&out).into_owned()
}
