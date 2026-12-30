use super::stranger_file::{StrangerFiles, check};
use crate::api::Api;
use crate::code::is_code;
use crate::content::{Content, Item};
use crate::depth::read_json;
use crate::document::{FOLDER_FORMAT, PAGE_FORMAT};
use crate::limits::{MAX_PACKED, MAX_UNPACKED};
use crate::meter::Meter;
use crate::page::{MISSING, SharePage};
use crate::problem::Problem;
use flate2::read::GzDecoder;
use serde_json::{Map, Value};
use std::io::Read;

const MAX_WORDS: usize = 200;
const GZIP: [u8; 2] = [0x1f, 0x8b];

/// A shared page or folder that was looked at and not saved.
#[derive(Clone, Debug)]
pub struct Opened {
    pub title: String,
    pub owner: String,
    pub content: Content,
    pub(super) files: StrangerFiles,
}

struct Document {
    content: Content,
    attachments: StrangerFiles,
}

impl Opened {
    pub fn file_count(&self) -> usize {
        self.files.len()
    }

    pub fn bytes(&self) -> u64 {
        self.files.values().map(|file| file.size).sum()
    }

    /// The ids of files that came with the page.
    pub fn file_ids(&self) -> Vec<String> {
        self.files.keys().cloned().collect()
    }
}

/// Reads a shared page or folder. No sign-in is needed and nothing is saved.
pub fn look(api: &Api, code: &str, meter: &Meter) -> Result<Opened, Problem> {
    if !is_code(code) {
        return Err(Problem::BadLink);
    }
    let about = api.about(code)?;
    let text = unpacked(api.content(code, meter)?, meter)?;
    let document = read(&text)?;
    check(api, &document.attachments, document.content.files_limit())?;
    Ok(Opened { title: tidy(&about.title), owner: tidy(&about.owner), content: document.content, files: document.attachments })
}

pub(super) fn tidy(text: &str) -> String {
    text.chars().filter(|letter| !letter.is_control()).take(MAX_WORDS).collect()
}

fn capped(reader: impl Read, limit: u64, broken: Problem) -> Result<Vec<u8>, Problem> {
    let mut bytes = Vec::new();
    reader.take(limit + 1).read_to_end(&mut bytes).map_err(|_| broken)?;
    if bytes.len() as u64 > limit { Err(Problem::Damaged) } else { Ok(bytes) }
}

fn unpacked(reader: impl Read, meter: &Meter) -> Result<Vec<u8>, Problem> {
    let broken = |_| if meter.is_cancelled() { Problem::Cancelled } else { Problem::Offline };
    let mut start = Vec::new();
    let mut reader = meter.count(reader);
    (&mut reader).take(2).read_to_end(&mut start).map_err(broken)?;
    let is_packed = start == GZIP;
    let whole = start.as_slice().chain(reader);
    if !is_packed {
        return capped(whole, MAX_UNPACKED, crate::answer::not_reached(Some(meter)));
    }
    let packed = capped(whole, MAX_PACKED, crate::answer::not_reached(Some(meter)))?;
    capped(GzDecoder::new(packed.as_slice()), MAX_UNPACKED, Problem::Damaged)
}

fn read(text: &[u8]) -> Result<Document, Problem> {
    let mut value: Value = read_json(text).ok().flatten().ok_or(Problem::Damaged)?;
    if value["kind"] != "folio" {
        return Err(Problem::NotFolio);
    }
    let key = match value["format"].as_u64() {
        Some(format) if format > FOLDER_FORMAT => return Err(Problem::NewerFormat),
        Some(FOLDER_FORMAT) => "folder",
        Some(PAGE_FORMAT) => "page",
        _ => return Err(Problem::Damaged),
    };
    let all = value.as_object_mut().ok_or(Problem::Damaged)?;
    let attachments = match all.remove("attachments") {
        Some(files) => serde_json::from_value(files).map_err(|_| Problem::Damaged)?,
        None => StrangerFiles::new(),
    };
    let body = all.remove(key).ok_or(Problem::Damaged)?;
    let mut content = read_content(key, body)?;
    check_content(&content, &attachments)?;
    tidy_titles(&mut content);
    Ok(Document { content, attachments })
}

fn read_content(key: &str, body: Value) -> Result<Content, Problem> {
    let one = Map::from_iter([(key.to_string(), body)]);
    serde_json::from_value(Value::Object(one)).map_err(|_| Problem::Damaged)
}

/// Every page is a document, a folder has 1 to 5 items, and every file item
/// names a file that came along.
fn check_content(content: &Content, files: &StrangerFiles) -> Result<(), Problem> {
    let items = match content {
        Content::Folder(folder) => folder.items.as_slice(),
        Content::Page(_) => &[],
    };
    let named = items.iter().all(|item| match item {
        Item::File { file, .. } => file == MISSING || files.contains_key(file),
        Item::Page { .. } => true,
    });
    let sound = named && content.check_items().is_ok() && content.pages().all(SharePage::is_document);
    if sound { Ok(()) } else { Err(Problem::Damaged) }
}

/// Item titles are a stranger's words, like the title.
fn tidy_titles(content: &mut Content) {
    let Content::Folder(folder) = content else { return };
    for item in &mut folder.items {
        let (Item::Page { title, .. } | Item::File { title, .. }) = item;
        *title = tidy(title);
    }
}
