use super::stranger_file::{StrangerFiles, check};
use crate::api::Api;
use crate::code::is_code;
use crate::depth::read_json;
use crate::document::FORMAT;
use crate::limits::{MAX_PACKED, MAX_UNPACKED};
use crate::meter::Meter;
use crate::page::SharePage;
use crate::problem::Problem;
use flate2::read::GzDecoder;
use serde::Deserialize;
use serde_json::Value;
use std::io::Read;

const MAX_WORDS: usize = 200;
const GZIP: [u8; 2] = [0x1f, 0x8b];

/// A shared page that was looked at and not saved.
#[derive(Clone, Debug)]
pub struct Opened {
    pub title: String,
    pub owner: String,
    pub page: SharePage,
    pub(super) files: StrangerFiles,
}

#[derive(Deserialize)]
struct Document {
    page: SharePage,
    #[serde(default)]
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

/// Reads a shared page. No sign-in is needed and nothing is saved.
pub fn look(api: &Api, code: &str, meter: &Meter) -> Result<Opened, Problem> {
    if !is_code(code) {
        return Err(Problem::BadLink);
    }
    let about = api.about(code)?;
    let text = unpacked(api.content(code, meter)?, meter)?;
    let document = read(&text)?;
    check(api, &document.attachments)?;
    Ok(Opened { title: tidy(&about.title), owner: tidy(&about.owner), page: document.page, files: document.attachments })
}

fn tidy(text: &str) -> String {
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
    let value: Value = read_json(text).ok().flatten().ok_or(Problem::Damaged)?;
    if value["kind"] != "folio" {
        return Err(Problem::NotFolio);
    }
    match value["format"].as_u64() {
        Some(format) if format > FORMAT => return Err(Problem::NewerFormat),
        Some(1..) => {}
        _ => return Err(Problem::Damaged),
    }
    let document: Document = serde_json::from_value(value).map_err(|_| Problem::Damaged)?;
    if document.page.doc["type"] == "doc" { Ok(document) } else { Err(Problem::Damaged) }
}
