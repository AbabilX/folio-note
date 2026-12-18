#![allow(dead_code)]

use folio_markdown::{AttachmentInfo, markdown_to_doc};
use serde_json::Value;
use std::path::PathBuf;

pub fn find_test_attachment(id: &str) -> Option<AttachmentInfo> {
    match id {
        "abc123" => Some(test_attachment("abc123", "report.pdf", "pdf", "application/pdf", 2048)),
        "img456" => Some(test_attachment("img456", "photo.png", "image", "image/png", 4096)),
        _ => None,
    }
}

fn test_attachment(id: &str, name: &str, kind: &str, mime: &str, size: i64) -> AttachmentInfo {
    AttachmentInfo { id: id.into(), name: name.into(), kind: kind.into(), mime: mime.into(), size }
}

pub fn parse(markdown: &str) -> Value {
    markdown_to_doc(markdown, &find_test_attachment)
}

pub fn fixtures_folder() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("fixtures")
}

pub fn fixture_names() -> Vec<String> {
    let mut names: Vec<String> = std::fs::read_dir(fixtures_folder())
        .unwrap()
        .filter_map(|entry| entry.ok())
        .filter_map(|entry| entry.file_name().into_string().ok())
        .filter_map(|name| name.strip_suffix(".md").map(String::from))
        .collect();
    names.sort();
    names
}

pub fn read_fixture(name: &str, extension: &str) -> String {
    std::fs::read_to_string(fixtures_folder().join(format!("{name}.{extension}"))).unwrap()
}
