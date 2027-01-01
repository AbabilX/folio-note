use super::attachment_docx;
use super::attachment_image::{self, MAX_IMAGE_BYTES};
use super::attachment_pdf::{self, MAX_PDF_BYTES};
use super::attachment_pptx;
use super::attachment_sheet::{self, MAX_SHEET_BYTES};
use super::attachment_source::{locate, read_limited, stored_file};
use super::attachment_text::{PART_CHARS, extension, is_text_like, window};
use super::office_zip::{MAX_OFFICE_BYTES, OfficeZip};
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

fn long_text(attachment: &Attachment, label: &str, text: &str, at: usize) -> Result<Reply, String> {
    let part = window(text, at)?;
    Ok(Reply::text(format!("# {}\n{label} · {}\n\n{}{}", attachment.name, part.range_label(), part.body, part.footer())))
}

fn inner_picture(file: &mut OfficeZip, pictures: &[String], number: u32) -> Result<Reply, String> {
    let part = pictures.get(number as usize - 1).ok_or_else(|| format!("there is no picture {number}; this file has {}", pictures.len()))?;
    let name = part.rsplit('/').next().unwrap_or(part);
    attachment_image::read(name, file.bytes(part, MAX_IMAGE_BYTES)?)
}

fn read_office(attachment: &Attachment, size: u64, bytes: &[u8], picture: Option<u32>, at: usize) -> Result<Reply, String> {
    let is_word = extension(&attachment.name) == "docx";
    let mut file = OfficeZip::open(bytes, if is_word { "Word (.docx)" } else { "PowerPoint (.pptx)" })?;
    let (found, mut label) = if is_word {
        (attachment_docx::read(&mut file)?, format!("Word document · {size} bytes"))
    } else {
        let (found, slides) = attachment_pptx::read(&mut file)?;
        (found, format!("PowerPoint · {size} bytes · {slides} {}", if slides == 1 { "slide" } else { "slides" }))
    };
    if let Some(number) = picture {
        return inner_picture(&mut file, &found.pictures, number);
    }
    if !found.pictures.is_empty() {
        label.push_str(&format!(" · {} inside: to see [picture 1], call again with picture=1", found.pictures.len()));
    }
    long_text(attachment, &label, &found.text, at)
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
    let picture = number(arguments, "picture")?;
    if picture.is_some() && !matches!(ext.as_str(), "docx" | "pptx") {
        return Err("picture works only for Word (.docx) and PowerPoint (.pptx) files".to_string());
    }
    let load = |limit: usize, label: &str| {
        if size as usize > limit { Err(too_big(&attachment, label)) } else { read_limited(&path, limit) }
    };
    match ext.as_str() {
        "png" | "jpg" | "jpeg" | "gif" | "webp" => attachment_image::read(&attachment.name, load(MAX_IMAGE_BYTES, "5 MB")?),
        "pdf" => attachment_pdf::read(&attachment.name, load(MAX_PDF_BYTES, "50 MB")?, start, end, PART_CHARS),
        "docx" | "pptx" => read_office(&attachment, size, &load(MAX_OFFICE_BYTES, "50 MB")?, picture, at),
        "xlsx" | "xls" | "xlsb" | "ods" => {
            let text = attachment_sheet::to_text(load(MAX_SHEET_BYTES, "20 MB")?)?;
            long_text(&attachment, &format!("spreadsheet · {size} bytes"), &text, at)
        }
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
