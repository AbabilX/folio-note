use lopdf::Document;
use serde::{Deserialize, Serialize};
use std::panic::{AssertUnwindSafe, catch_unwind};

const MAX_PAGE_BYTES: usize = 32 * 1024 * 1024;

#[derive(Debug, Serialize, Deserialize)]
pub struct PdfPart {
    pub total_pages: u32,
    pub first_page: u32,
    pub pages: Vec<(u32, String)>,
    pub next_page: Option<u32>,
    pub cut_page: Option<u32>,
}

pub fn plural(count: u32) -> String {
    if count == 1 { "1 page".to_string() } else { format!("{count} pages") }
}

fn load(bytes: &[u8]) -> Result<Document, String> {
    let head = &bytes[..bytes.len().min(1024)];
    if !head.windows(4).any(|window| window == b"%PDF") {
        return Err("this file is not a valid PDF".to_string());
    }
    let document = catch_unwind(|| Document::load_mem(bytes))
        .map_err(|_| "this PDF could not be read (it may be damaged)".to_string())?
        .map_err(|_| "this PDF could not be read (it may be damaged or password-protected)".to_string())?;
    if document.is_encrypted() {
        return Err("this PDF is password-protected, so its text cannot be read".to_string());
    }
    Ok(document)
}

fn page_text(document: &Document, number: u32) -> String {
    let attempt = catch_unwind(AssertUnwindSafe(|| document.extract_text_with_limit(&[number], MAX_PAGE_BYTES)));
    match attempt {
        Ok(Ok(text)) => text.trim().to_string(),
        _ => "(the text of this page could not be read)".to_string(),
    }
}

pub fn extract(bytes: &[u8], start: u32, end: u32, cap: usize) -> Result<PdfPart, String> {
    let document = load(bytes)?;
    let total_pages = document.get_pages().len() as u32;
    if total_pages == 0 {
        return Err("this PDF has no readable pages".to_string());
    }
    if start > total_pages {
        return Err(format!("this PDF has {}; start_page {start} is past the end", plural(total_pages)));
    }
    let end = end.min(total_pages);
    if end < start {
        return Err(format!("end_page {end} is before start_page {start}"));
    }
    let mut part = PdfPart { total_pages, first_page: start, pages: Vec::new(), next_page: None, cut_page: None };
    let mut used = 0;
    for number in start..=end {
        let mut text = page_text(&document, number);
        let length = text.chars().count();
        if !part.pages.is_empty() && used + length > cap {
            part.next_page = Some(number);
            break;
        }
        if length > cap {
            text = text.chars().take(cap).collect();
            part.cut_page = Some(number);
        }
        used += text.chars().count();
        part.pages.push((number, text));
    }
    Ok(part)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_bytes_that_are_not_a_pdf() {
        assert!(extract(b"hello world", 1, 9, 100).unwrap_err().contains("not a valid PDF"));
    }

    #[test]
    fn damaged_pdf_is_an_error_not_a_panic() {
        assert!(extract(b"%PDF-1.4 \x00\xff garbage", 1, 9, 100).is_err());
    }

    #[test]
    fn plural_words() {
        assert_eq!(plural(1), "1 page");
        assert_eq!(plural(3), "3 pages");
    }
}
