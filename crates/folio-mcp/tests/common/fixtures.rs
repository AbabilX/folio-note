#![allow(dead_code)]

use lopdf::content::{Content, Operation};
use lopdf::{Document, Object, Stream, dictionary};
use super::{Folio, first_number};
use serde_json::{Value, json};
use std::io::{Cursor, Write};

const PNG_1X1_HEX: &str = "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082";

pub fn png_1x1() -> Vec<u8> {
    (0..PNG_1X1_HEX.len()).step_by(2).map(|i| u8::from_str_radix(&PNG_1X1_HEX[i..i + 2], 16).unwrap()).collect()
}

fn page_content(text: &str) -> Vec<u8> {
    let mut operations = vec![Operation::new("BT", vec![]), Operation::new("Tf", vec!["F1".into(), 24.into()]), Operation::new("Td", vec![50.into(), 700.into()])];
    if !text.is_empty() {
        operations.push(Operation::new("Tj", vec![Object::string_literal(text)]));
    }
    operations.push(Operation::new("ET", vec![]));
    Content { operations }.encode().unwrap()
}

pub fn pdf_with_pages(texts: &[&str]) -> Vec<u8> {
    let mut doc = Document::with_version("1.5");
    let pages_id = doc.new_object_id();
    let font_id = doc.add_object(dictionary! { "Type" => "Font", "Subtype" => "Type1", "BaseFont" => "Helvetica", "Encoding" => "WinAnsiEncoding" });
    let resources_id = doc.add_object(dictionary! { "Font" => dictionary! { "F1" => font_id } });
    let mut kids: Vec<Object> = Vec::new();
    for text in texts {
        let content_id = doc.add_object(Stream::new(dictionary! {}, page_content(text)));
        let page_id = doc.add_object(dictionary! { "Type" => "Page", "Parent" => pages_id, "Contents" => content_id });
        kids.push(page_id.into());
    }
    let pages = dictionary! {
        "Type" => "Pages",
        "Kids" => kids,
        "Count" => texts.len() as i64,
        "Resources" => resources_id,
        "MediaBox" => vec![0.into(), 0.into(), 595.into(), 842.into()],
    };
    doc.objects.insert(pages_id, Object::Dictionary(pages));
    let catalog_id = doc.add_object(dictionary! { "Type" => "Catalog", "Pages" => pages_id });
    doc.trailer.set("Root", catalog_id);
    let mut bytes = Vec::new();
    doc.save_to(&mut bytes).unwrap();
    bytes
}

pub fn docx_with_xml(document_xml: &str) -> Vec<u8> {
    let mut writer = zip::ZipWriter::new(Cursor::new(Vec::new()));
    let options = zip::write::SimpleFileOptions::default();
    writer.start_file("[Content_Types].xml", options).unwrap();
    writer.write_all(b"<Types/>").unwrap();
    writer.start_file("word/document.xml", options).unwrap();
    writer.write_all(document_xml.as_bytes()).unwrap();
    writer.finish().unwrap().into_inner()
}

pub fn docx_body(body: &str) -> Vec<u8> {
    docx_with_xml(&format!(
        r#"<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>{body}</w:body></w:document>"#
    ))
}

pub struct AttachmentFixture {
    pub folio: Folio,
    pub page: i64,
}

pub fn fixture() -> AttachmentFixture {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let page = first_number(&folio.ok("create_page", json!({"space_id": space, "title": "Docs"})));
    AttachmentFixture { folio, page }
}

impl AttachmentFixture {
    pub fn attach(&mut self, name: &str, bytes: &[u8]) -> String {
        let source = self.folio.data_dir.join(name);
        std::fs::write(&source, bytes).unwrap();
        let reply = self.folio.ok("attach_file", json!({"page_id": self.page, "path": source}));
        reply.rsplit("Attachment id: ").next().unwrap().trim().to_string()
    }

    pub fn read(&mut self, id: &str, extra: Value) -> String {
        let mut arguments = json!({"page_id": self.page, "attachment_id": id});
        arguments.as_object_mut().unwrap().extend(extra.as_object().unwrap().clone());
        self.folio.ok("read_attachment", arguments)
    }

    pub fn refused(&mut self, id: &str) -> String {
        self.folio.refused("read_attachment", json!({"page_id": self.page, "attachment_id": id}))
    }
}
