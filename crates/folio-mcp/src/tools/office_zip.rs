//! Word and PowerPoint files are zip files with XML parts and pictures.
use quick_xml::Reader;
use quick_xml::events::{BytesRef, Event};
use std::collections::HashMap;
use std::io::{Cursor, Read};
use zip::ZipArchive;

use super::docx_parts::attribute;

pub const MAX_OFFICE_BYTES: usize = 50 * 1024 * 1024;
const MAX_XML_BYTES: u64 = 20 * 1024 * 1024;
const MAX_ENTRIES: usize = 5_000;
const PICTURE_TYPES: [&str; 5] = [".png", ".jpg", ".jpeg", ".gif", ".webp"];

pub struct OfficeZip<'a> {
    archive: ZipArchive<Cursor<&'a [u8]>>,
    /// What the file is, for messages: "Word (.docx)".
    kind: &'static str,
    /// How much XML may still be unpacked.
    xml_left: u64,
}

impl<'a> OfficeZip<'a> {
    pub fn open(bytes: &'a [u8], kind: &'static str) -> Result<Self, String> {
        let archive = ZipArchive::new(Cursor::new(bytes)).map_err(|_| not_readable(kind))?;
        if archive.len() > MAX_ENTRIES {
            return Err(format!("this {kind} file holds too many parts (over {MAX_ENTRIES}) to read safely"));
        }
        Ok(Self { archive, kind, xml_left: MAX_XML_BYTES })
    }

    pub fn not_readable(&self) -> String {
        not_readable(self.kind)
    }

    /// An XML part as text, None when the file has no such part.
    pub fn xml(&mut self, name: &str) -> Result<Option<String>, String> {
        let too_large = format!("this {} file's text is too large to read safely (over 20 MB uncompressed)", self.kind);
        let damaged = self.not_readable();
        let Ok(entry) = self.archive.by_name(name) else { return Ok(None) };
        let mut bytes = Vec::new();
        entry.take(self.xml_left + 1).read_to_end(&mut bytes).map_err(|_| damaged)?;
        self.xml_left = self.xml_left.checked_sub(bytes.len() as u64).ok_or(too_large)?;
        Ok(Some(String::from_utf8_lossy(&bytes).into_owned()))
    }

    /// What the links of a part point to: link id to part name in this file.
    pub fn links_of(&mut self, part: &str) -> Result<HashMap<String, String>, String> {
        let (folder, file) = part.rsplit_once('/').unwrap_or(("", part));
        let xml = self.xml(&format!("{folder}/_rels/{file}.rels"))?.unwrap_or_default();
        Ok(read_links(&xml, folder))
    }

    pub fn bytes(&mut self, name: &str, limit: usize) -> Result<Vec<u8>, String> {
        let entry = self.archive.by_name(name).map_err(|_| "this picture is missing in the file".to_string())?;
        let mut bytes = Vec::new();
        entry.take(limit as u64 + 1).read_to_end(&mut bytes).map_err(|_| "this picture is damaged".to_string())?;
        if bytes.len() > limit { Err(format!("this picture is over {} MB, so it was not read", limit / 1024 / 1024)) } else { Ok(bytes) }
    }
}

fn not_readable(kind: &str) -> String {
    format!("this is not a readable {kind} file")
}

/// `../media/a.png` seen from `ppt/slides` is `ppt/media/a.png`.
fn part_name(folder: &str, target: &str) -> String {
    let start = if target.starts_with('/') { "" } else { folder };
    let mut steps: Vec<&str> = start.split('/').filter(|step| !step.is_empty()).collect();
    for step in target.split('/') {
        match step {
            "" | "." => {}
            ".." => drop(steps.pop()),
            name => steps.push(name),
        }
    }
    steps.join("/")
}

fn read_links(xml: &str, folder: &str) -> HashMap<String, String> {
    let mut reader = Reader::from_str(xml);
    let mut links = HashMap::new();
    while let Ok(event) = reader.read_event() {
        match event {
            Event::Start(tag) | Event::Empty(tag) if tag.local_name().as_ref() == "Relationship" && attribute(&tag, "TargetMode") != "External" => {
                links.insert(attribute(&tag, "Id"), part_name(folder, &attribute(&tag, "Target")));
            }
            Event::Eof => break,
            _ => {}
        }
    }
    links
}

/// `&amp;` and its like as the character they stand for.
pub fn character_of(reference: &BytesRef) -> Option<String> {
    reference.resolve_char_ref().ok().flatten().map(String::from).or_else(|| {
        let known = [("amp", "&"), ("lt", "<"), ("gt", ">"), ("quot", "\""), ("apos", "'")];
        known.iter().find(|(name, _)| *name == &**reference).map(|(_, text)| text.to_string())
    })
}

/// The pictures met while reading, numbered from 1 in reading order.
#[derive(Default)]
pub struct Pictures {
    pub links: HashMap<String, String>,
    pub parts: Vec<String>,
}

impl Pictures {
    /// The mark that stands in the text for the picture behind a link.
    pub fn mark(&mut self, link: &str) -> Option<String> {
        let part = self.links.get(link)?;
        let lower = part.to_ascii_lowercase();
        if !PICTURE_TYPES.iter().any(|ending| lower.ends_with(ending)) {
            return Some("[picture in a format that cannot be shown]".to_string());
        }
        let known = self.parts.iter().position(|known| known == part);
        let index = known.unwrap_or_else(|| {
            self.parts.push(part.clone());
            self.parts.len() - 1
        });
        Some(format!("[picture {}]", index + 1))
    }
}

/// A file as text, and the parts that hold its pictures.
pub struct OfficeText {
    pub text: String,
    pub pictures: Vec<String>,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn links_stay_inside_the_file() {
        assert_eq!(part_name("ppt/slides", "../media/a.png"), "ppt/media/a.png");
        assert_eq!(part_name("ppt", "slides/slide1.xml"), "ppt/slides/slide1.xml");
        assert_eq!(part_name("ppt", "/ppt/slides/slide1.xml"), "ppt/slides/slide1.xml");
        assert_eq!(part_name("ppt", "../../../etc/passwd"), "etc/passwd");
    }

    #[test]
    fn a_picture_used_twice_keeps_its_number() {
        let links = [("a", "m/1.png"), ("b", "m/2.JPG"), ("c", "m/3.emf")].map(|(id, part)| (id.to_string(), part.to_string()));
        let mut pictures = Pictures { links: HashMap::from(links), parts: Vec::new() };
        let marks: Vec<Option<String>> = ["a", "b", "a", "x"].iter().map(|id| pictures.mark(id)).collect();
        assert_eq!(marks, [Some("[picture 1]".into()), Some("[picture 2]".into()), Some("[picture 1]".into()), None]);
        assert!(pictures.mark("c").unwrap().contains("cannot"));
    }
}
