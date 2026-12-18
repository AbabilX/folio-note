use crate::base64_bytes::{decoded_len, first_bytes};
use serde::{Deserialize, Serialize};

pub const MAX_ATTACHMENTS: usize = 10;
pub const MAX_IMAGE_BYTES: usize = 5 * 1024 * 1024;
pub const MAX_PDF_BYTES: usize = 20 * 1024 * 1024;
pub const MAX_TOTAL_BYTES: usize = 24 * 1024 * 1024;
pub const MAX_PASTED_CHARS: usize = 200_000;
pub const MAX_NAME_CHARS: usize = 200;
pub const IMAGE_TYPES: [&str; 4] = ["image/png", "image/jpeg", "image/gif", "image/webp"];

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum AttachmentKind {
    Image,
    Pdf,
    Text,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Attachment {
    pub kind: AttachmentKind,
    pub name: String,
    pub media_type: String,
    pub data: String,
}

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct PromptSupport {
    #[serde(default)]
    pub images: bool,
    #[serde(default)]
    pub pdfs: bool,
}

impl PromptSupport {
    pub fn refusal(&self, attachments: &[Attachment]) -> Option<String> {
        let has = |kind: AttachmentKind| attachments.iter().any(|item| item.kind == kind);
        if has(AttachmentKind::Image) && !self.images {
            return Some("This agent cannot read images. Remove them or switch to an agent that can.".into());
        }
        if has(AttachmentKind::Pdf) && !self.pdfs {
            return Some("This agent cannot read PDF files. Remove them or switch to an agent that can.".into());
        }
        None
    }
}

fn starts_like(media_type: &str, head: &[u8]) -> bool {
    match media_type {
        "image/png" => head.starts_with(b"\x89PNG\r\n\x1a\n"),
        "image/jpeg" => head.starts_with(b"\xff\xd8\xff"),
        "image/gif" => head.starts_with(b"GIF87a") || head.starts_with(b"GIF89a"),
        "image/webp" => head.starts_with(b"RIFF") && head.get(8..12) == Some(b"WEBP"),
        "application/pdf" => head.starts_with(b"%PDF-"),
        _ => false,
    }
}

fn binary_size(item: &Attachment, limit: usize, label: &str) -> Result<usize, String> {
    let size = decoded_len(&item.data).ok_or_else(|| format!("{} could not be read.", item.name))?;
    if size > limit {
        return Err(format!("{} is larger than {label}.", item.name));
    }
    if !starts_like(&item.media_type, &first_bytes(&item.data, 12)) {
        return Err(format!("{} is not a real PNG, JPEG, GIF, WebP or PDF file.", item.name));
    }
    Ok(size)
}

fn size_of(item: &Attachment) -> Result<usize, String> {
    if item.name.chars().count() > MAX_NAME_CHARS {
        return Err("An attachment name is too long.".into());
    }
    match item.kind {
        AttachmentKind::Image if IMAGE_TYPES.contains(&item.media_type.as_str()) => binary_size(item, MAX_IMAGE_BYTES, "5 MB"),
        AttachmentKind::Image => Err(format!("{} is not a PNG, JPEG, GIF or WebP image.", item.name)),
        AttachmentKind::Pdf if item.media_type == "application/pdf" => binary_size(item, MAX_PDF_BYTES, "20 MB"),
        AttachmentKind::Pdf => Err(format!("{} is not a PDF file.", item.name)),
        AttachmentKind::Text if item.data.chars().count() > MAX_PASTED_CHARS => Err("A pasted text is too long.".into()),
        AttachmentKind::Text => Ok(item.data.len()),
    }
}

pub fn check_attachments(attachments: &[Attachment]) -> Result<(), String> {
    if attachments.len() > MAX_ATTACHMENTS {
        return Err(format!("Attach at most {MAX_ATTACHMENTS} files to one message."));
    }
    let mut total = 0;
    for item in attachments {
        total += size_of(item)?;
    }
    if total > MAX_TOTAL_BYTES {
        return Err("These attachments are larger than 24 MB together.".into());
    }
    Ok(())
}
