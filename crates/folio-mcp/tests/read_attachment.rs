mod common;

use common::fixtures::{docx_body, docx_with_xml, fixture, pdf_with_pages, png_1x1};
use serde_json::json;

#[test]
fn image_comes_back_as_image_content() {
    let mut f = fixture();
    let png = png_1x1();
    let id = f.attach("dot.png", &png);
    let reply = f.folio.request("tools/call", json!({"name": "read_attachment", "arguments": {"page_id": f.page, "attachment_id": id}}));
    let content = reply["result"]["content"].as_array().unwrap();
    assert_eq!(content.len(), 2);
    assert!(content[0]["text"].as_str().unwrap().contains("dot.png"));
    assert!(content[0]["text"].as_str().unwrap().contains("1x1"));
    assert_eq!(content[1]["type"], "image");
    assert_eq!(content[1]["mimeType"], "image/png");
    assert!(content[1]["data"].as_str().unwrap().starts_with("iVBORw0KGgo"));
    assert_eq!(reply["result"]["isError"], false);
}

#[test]
fn oversized_image_is_refused() {
    let mut f = fixture();
    let mut big = png_1x1();
    big.resize(5 * 1024 * 1024 + 1, 0);
    let id = f.attach("big.png", &big);
    assert!(f.refused(&id).contains("5 MB"));
}

#[test]
fn image_with_wrong_bytes_is_not_sent() {
    let mut f = fixture();
    let id = f.attach("fake.png", b"this is not a png");
    assert!(f.refused(&id).contains("does not look like"));
}

#[test]
fn pdf_text_comes_with_page_markers() {
    let mut f = fixture();
    let id = f.attach("report.pdf", &pdf_with_pages(&["Alpha page", "Beta page", "Gamma page"]));
    let all = f.read(&id, json!({}));
    assert!(all.contains("--- page 1 ---") && all.contains("Alpha page"), "{all}");
    assert!(all.contains("--- page 3 ---") && all.contains("Gamma page"), "{all}");
    assert!(all.contains("3 pages"), "{all}");
    let middle = f.read(&id, json!({"start_page": 2, "end_page": 2}));
    assert!(middle.contains("Beta page") && !middle.contains("Alpha page") && !middle.contains("Gamma page"), "{middle}");
}

#[test]
fn long_pdf_stops_at_the_cap_and_says_where_to_continue() {
    let mut f = fixture();
    let long = "word ".repeat(5000);
    let id = f.attach("long.pdf", &pdf_with_pages(&[&long, &long, &long]));
    let first = f.read(&id, json!({}));
    assert!(first.contains("--- page 1 ---") && !first.contains("--- page 2 ---"), "{}", &first[..200]);
    assert!(first.contains("start_page=2"), "{}", &first[first.len() - 200..]);
}

#[test]
fn page_range_past_the_end_is_refused() {
    let mut f = fixture();
    let id = f.attach("short.pdf", &pdf_with_pages(&["One"]));
    let reply = f.folio.refused("read_attachment", json!({"page_id": f.page, "attachment_id": id, "start_page": 5}));
    assert!(reply.contains("1 page"), "{reply}");
}

#[test]
fn scanned_pdf_says_there_is_no_text_layer() {
    let mut f = fixture();
    let id = f.attach("scan.pdf", &pdf_with_pages(&["", ""]));
    let text = f.read(&id, json!({}));
    assert!(text.contains("no text layer") && text.contains("agent panel"), "{text}");
}

#[test]
fn broken_pdf_is_an_error_and_the_server_keeps_going() {
    let mut f = fixture();
    let id = f.attach("broken.pdf", b"%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 99 0 R >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF");
    let reply = f.refused(&id);
    assert!(reply.contains("PDF"), "{reply}");
    assert_eq!(f.folio.request("ping", json!({}))["result"], json!({}));
}

#[test]
fn docx_becomes_markdown() {
    let mut f = fixture();
    let body = r#"
<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Plan</w:t></w:r></w:p>
<w:p><w:r><w:t xml:space="preserve">Hello </w:t></w:r><w:r><w:t>world &amp; co</w:t></w:r></w:p>
<w:p><w:pPr><w:pStyle w:val="ListParagraph"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr><w:r><w:t>first</w:t></w:r></w:p>
<w:p><w:pPr><w:numPr><w:numId w:val="1"/></w:numPr></w:pPr><w:r><w:t>second</w:t></w:r></w:p>
<w:tbl><w:tr><w:tc><w:p><w:r><w:t>Name</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Qty</w:t></w:r></w:p></w:tc></w:tr>
<w:tr><w:tc><w:p><w:r><w:t>a|b</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>2</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
<w:p><w:r><w:t>The end</w:t></w:r></w:p>"#;
    let id = f.attach("plan.docx", &docx_body(body));
    let text = f.read(&id, json!({}));
    let expected = "# Plan\n\nHello world & co\n\n- first\n- second\n\n| Name | Qty |\n| --- | --- |\n| a\\|b | 2 |\n\nThe end";
    assert!(text.contains(expected), "{text}");
}

#[test]
fn long_docx_pages_by_offset() {
    let mut f = fixture();
    let paragraph = format!("<w:p><w:r><w:t>{}</w:t></w:r></w:p>", "x".repeat(30_000));
    let id = f.attach("long.docx", &docx_body(&paragraph.repeat(3)));
    let first = f.read(&id, json!({}));
    assert!(first.contains("offset=40000"), "{}", &first[first.len() - 200..]);
    let second = f.read(&id, json!({"offset": 40000}));
    assert!(second.contains("x") && second.contains("offset=80000"), "{}", &second[..300]);
    let last = f.read(&id, json!({"offset": 80000}));
    assert!(!last.contains("offset="), "{}", &last[last.len() - 200..]);
}

#[test]
fn docx_zip_bomb_is_refused() {
    let mut f = fixture();
    let xml = format!(r#"<w:document xmlns:w="x"><w:body><w:p><w:r><w:t>{}</w:t></w:r></w:p></w:body></w:document>"#, " ".repeat(21 * 1024 * 1024));
    let bomb = docx_with_xml(&xml);
    assert!(bomb.len() < 200_000);
    let id = f.attach("bomb.docx", &bomb);
    assert!(f.refused(&id).contains("too large"));
}

#[test]
fn docx_without_a_document_part_is_refused() {
    let mut f = fixture();
    let id = f.attach("empty.docx", b"PK\x05\x06\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0\0");
    assert!(f.refused(&id).contains("Word"));
}

#[test]
fn text_like_files_are_returned_as_text() {
    let mut f = fixture();
    let id = f.attach("data.csv", b"a,b\n1,2\n");
    assert!(f.read(&id, json!({})).contains("a,b\n1,2"));
    let id = f.attach("tool.rs", b"fn main() {}\n");
    assert!(f.read(&id, json!({})).contains("fn main()"));
}

#[test]
fn text_that_is_not_utf8_is_not_readable() {
    let mut f = fixture();
    let id = f.attach("latin.txt", &[0x66, 0xff, 0xfe, 0x00]);
    assert!(f.read(&id, json!({})).contains("content not readable"));
}

#[test]
fn unknown_types_report_what_they_are() {
    let mut f = fixture();
    let id = f.attach("archive.zip", b"PK\x03\x04 data");
    let text = f.read(&id, json!({}));
    assert!(text.contains("archive.zip") && text.contains("content not readable") && text.contains("bytes"), "{text}");
}
