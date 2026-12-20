use super::attachment_docx::{self, MAX_DOCX_BYTES};
use super::attachment_image::{self, MAX_IMAGE_BYTES};
use super::attachment_pdf::{self, MAX_PDF_BYTES};
use super::attachment_source::{locate, read_limited, stored_file};
use super::attachment_text::{PART_CHARS, extension, is_text_like, window};
use super::text_file::MAX_TEXT_BYTES;
use super::{Context, args};
use base64::Engine;
use base64::engine::general_purpose::STANDARD;
use folio_store::Attachment;
use serde_json::{Value, json};

pub struct Image {
    pub bytes: Vec<u8>,
    pub mime: &'static str,
}

pub struct Reply {
    pub text: String,
    pub image: Option<Image>,
}

impl Reply {
    pub fn text(text: String) -> Reply {
        Reply { text, image: None }
    }

    pub fn into_content(self) -> Vec<Value> {
        let mut content = vec![json!({ "type": "text", "text": self.text })];
        if let Some(image) = self.image {
            content.push(json!({ "type": "image", "data": STANDARD.encode(&image.bytes), "mimeType": image.mime }));
        }
        content
    }

    pub fn into_text(self) -> String {
        match self.image {
            Some(_) => format!("{}\n(The image itself is not shown inside batch; call read_attachment on its own to see it.)", self.text),
            None => self.text,
        }
    }
}

fn number(arguments: &Value, key: &str) -> Result<Option<u32>, String> {
    match args::optional_integer(arguments, key)? {
        Some(value) if value < 1 || value > u32::MAX as i64 => Err(format!("{key} must be 1 or more")),
        other => Ok(other.map(|value| value as u32)),
    }
}

fn offset(arguments: &Value) -> Result<usize, String> {
    match args::optional_integer(arguments, "offset")? {
        Some(value) if value < 0 => Err("offset must be 0 or more".to_string()),
        other => Ok(other.unwrap_or(0) as usize),
    }
}

fn too_big(attachment: &Attachment, limit: &str) -> String {
    format!("\"{}\" is {} bytes, which is over the {limit} limit for reading, so it was not read", attachment.name, attachment.size)
}

fn read_text(attachment: &Attachment, size: u64, bytes: Vec<u8>, at: usize) -> Result<Reply, String> {
    let name = &attachment.name;
    let Ok(text) = String::from_utf8(bytes) else {
        return Ok(Reply::text(format!("# {name}\n{} bytes\ncontent not readable: the file is not UTF-8 text", size)));
    };
    let part = window(&text, at)?;
    Ok(Reply::text(format!("# {name}\ntext · {size} bytes · {}\n\n{}{}", part.range_label(), part.body, part.footer())))
}

fn read_docx(attachment: &Attachment, size: u64, bytes: Vec<u8>, at: usize) -> Result<Reply, String> {
    let part = window(&attachment_docx::to_markdown(&bytes)?, at)?;
    let name = &attachment.name;
    Ok(Reply::text(format!("# {name}\nWord document · {size} bytes · {}\n\n{}{}", part.range_label(), part.body, part.footer())))
}

fn unreadable(attachment: &Attachment, size: u64, ext: &str) -> Reply {
    let kind = if ext.is_empty() { "no extension" } else { ext };
    Reply::text(format!("# {}\n{} · {kind} · {size} bytes\ncontent not readable: Folio Note cannot read this kind of file", attachment.name, attachment.mime))
}

pub fn read(context: &Context, arguments: &Value) -> Result<Reply, String> {
    let attachment = locate(context, arguments)?;
    let (path, size) = stored_file(context, &attachment)?;
    let ext = extension(&attachment.name);
    let (start, end) = (number(arguments, "start_page")?.unwrap_or(1), number(arguments, "end_page")?.unwrap_or(u32::MAX));
    let at = offset(arguments)?;
    let load = |limit: usize, label: &str| {
        if size as usize > limit { Err(too_big(&attachment, label)) } else { read_limited(&path, limit) }
    };
    match ext.as_str() {
        "png" | "jpg" | "jpeg" | "gif" | "webp" => attachment_image::read(&attachment.name, load(MAX_IMAGE_BYTES, "5 MB")?),
        "pdf" => attachment_pdf::read(&attachment.name, load(MAX_PDF_BYTES, "50 MB")?, start, end, PART_CHARS),
        "docx" => read_docx(&attachment, size, load(MAX_DOCX_BYTES, "50 MB")?, at),
        other if is_text_like(other) => read_text(&attachment, size, load(MAX_TEXT_BYTES, "5 MB")?, at),
        other => Ok(unreadable(&attachment, size, other)),
    }
}

pub fn read_text_only(context: &Context, arguments: &Value) -> Result<String, String> {
    read(context, arguments).map(Reply::into_text)
}

pub fn read_content(context: &Context, arguments: &Value) -> Result<Vec<Value>, String> {
    read(context, arguments).map(Reply::into_content)
}
