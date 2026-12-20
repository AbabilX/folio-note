use super::docx_markdown;
use std::io::{Cursor, Read};
use zip::ZipArchive;

pub const MAX_DOCX_BYTES: usize = 50 * 1024 * 1024;
const MAX_XML_BYTES: u64 = 20 * 1024 * 1024;
const MAX_ENTRIES: usize = 5_000;
const BODY_PART: &str = "word/document.xml";
const NOT_WORD: &str = "this is not a readable Word (.docx) file";

pub fn to_markdown(bytes: &[u8]) -> Result<String, String> {
    let mut archive = ZipArchive::new(Cursor::new(bytes)).map_err(|_| NOT_WORD.to_string())?;
    if archive.len() > MAX_ENTRIES {
        return Err(format!("this Word file holds too many parts (over {MAX_ENTRIES}) to read safely"));
    }
    let entry = archive.by_name(BODY_PART).map_err(|_| NOT_WORD.to_string())?;
    let too_large = || "this Word file's text is too large to read safely (over 20 MB uncompressed)".to_string();
    if entry.size() > MAX_XML_BYTES {
        return Err(too_large());
    }
    let mut xml = Vec::new();
    entry.take(MAX_XML_BYTES + 1).read_to_end(&mut xml).map_err(|_| NOT_WORD.to_string())?;
    if xml.len() as u64 > MAX_XML_BYTES {
        return Err(too_large());
    }
    docx_markdown::convert(&String::from_utf8_lossy(&xml))
}
