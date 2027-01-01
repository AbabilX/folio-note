use super::docx_markdown;
use super::office_zip::{OfficeText, OfficeZip, Pictures};

const BODY_PART: &str = "word/document.xml";

pub fn read(file: &mut OfficeZip) -> Result<OfficeText, String> {
    let xml = file.xml(BODY_PART)?.ok_or_else(|| file.not_readable())?;
    let mut pictures = Pictures { links: file.links_of(BODY_PART)?, parts: Vec::new() };
    let text = docx_markdown::convert(&xml, &mut pictures)?;
    Ok(OfficeText { text, pictures: pictures.parts })
}
