mod common;

use common::fixtures::{AttachmentFixture, docx_body, fixture, pdf_with_pages, png_1x1};
use common::office::*;
use serde_json::{Value, json};

fn raw(f: &mut AttachmentFixture, id: &str, picture: i64) -> Value {
    f.folio.request("tools/call", json!({"name": "read_attachment", "arguments": {"page_id": f.page, "attachment_id": id, "picture": picture}}))["result"].clone()
}

#[test]
fn a_presentation_reads_slide_by_slide_in_the_shown_order() {
    let mut f = fixture();
    let id = f.attach("deck.pptx", &presentation(&png_1x1()));
    let text = f.read(&id, json!({}));
    let wanted = "## Slide 1: আমাদের পরিকল্পনা\n\nGrow & learn\n\nShip it\n\nNotes: Say hello first\n\n## Slide 2: Results\n\n| Month | Sales |\n| --- | --- |\n| May | 12 |\n\n[picture 1]";
    assert!(text.contains(wanted), "{text}");
    assert!(text.contains("PowerPoint") && text.contains("2 slides") && text.contains("picture=1"), "{text}");
}

#[test]
fn a_picture_inside_a_presentation_or_a_word_file_can_be_seen() {
    let mut f = fixture();
    let deck = f.attach("deck.pptx", &presentation(&png_1x1()));
    let word = zip_of(&[
        ("word/document.xml", br#"<w:document xmlns:w="w" xmlns:a="a" xmlns:r="r"><w:body><w:p><w:r><w:t>Look:</w:t></w:r><w:r><w:drawing><a:blip r:embed="rId7"/></w:drawing></w:r></w:p></w:body></w:document>"#),
        ("word/_rels/document.xml.rels", relations(&[("rId7", "media/a.png")]).as_bytes()),
        ("word/media/a.png", &png_1x1()),
    ]);
    let word = f.attach("doc.docx", &word);
    assert!(f.read(&word, json!({})).contains("Look: [picture 1]"));
    for id in [deck, word] {
        let seen = raw(&mut f, &id, 1);
        assert_eq!((seen["isError"].clone(), seen["content"][1]["type"].clone()), (json!(false), json!("image")), "{seen}");
        assert_eq!(raw(&mut f, &id, 2)["isError"], true);
        assert_eq!(raw(&mut f, &id, 0)["isError"], true);
    }
    let pdf = f.attach("a.pdf", &pdf_with_pages(&["x"]));
    assert_eq!(raw(&mut f, &pdf, 1)["isError"], true);
}

#[test]
fn a_spreadsheet_reads_as_tables_with_cell_names() {
    let mut f = fixture();
    let rows = format!(
        r#"<row r="1">{}{}</row><row r="2">{}{}<c r="D2" s="1"><v>46023</v></c></row><row r="5">{}<c r="B5" t="b"><v>1</v></c><c r="C5" t="e"><v>#DIV/0!</v></c></row>"#,
        text_cell("A1", "পণ্য"), text_cell("B1", "a|b"), text_cell("A2", "আম"), number_cell("B2", 120.5), number_cell("A5", 7.0)
    );
    let id = f.attach("book.xlsx", &workbook(&rows));
    let text = f.read(&id, json!({}));
    let wanted = "## Sheet: হিসাব\n\n|  | A | B | C | D |\n| --- | --- | --- | --- | --- |\n| 1 | পণ্য | a\\|b |  |  |\n| 2 | আম | 120.5 |  | 2026-01-01 |\n| 5 | 7 | TRUE | #DIV/0! |  |";
    assert!(text.contains(wanted), "{text}");
    assert!(text.contains("## Sheet: Old (hidden)\n\n(empty)"), "{text}");
}

#[test]
fn a_cell_far_away_costs_nothing_and_long_sheets_go_on_in_parts() {
    let mut f = fixture();
    let far = format!(r#"<row r="1">{}</row><row r="1048576">{}</row>"#, number_cell("A1", 1.0), number_cell("XFD1048576", 2.0));
    let id = f.attach("far.xlsx", &workbook(&far));
    let text = f.read(&id, json!({}));
    assert!(text.len() < 5_000 && text.contains("1048576") && text.contains("XFD"), "{}", text.len());
    let long: String = (1..=5000).map(|n| format!(r#"<row r="{n}">{}</row>"#, text_cell(&format!("A{n}"), &format!("row number {n}")))).collect();
    let id = f.attach("long.xlsx", &workbook(&long));
    let first = f.read(&id, json!({}));
    assert!(first.contains("offset=40000") && !first.contains("row number 5000"));
    let whole = f.read(&id, json!({"offset": 80000}));
    assert!(whole.contains("row number"));
}

#[test]
fn damaged_and_overfull_files_are_refused_and_the_server_goes_on() {
    let mut f = fixture();
    let bomb = vec![b' '; 30 * 1024 * 1024];
    let files = [
        ("a.pptx", b"not a zip".to_vec()),
        ("b.pptx", zip_of(&[("word/document.xml", b"<x/>")])),
        ("c.pptx", zip_of(&[("ppt/presentation.xml", &bomb)])),
        ("d.xlsx", b"not a zip".to_vec()),
        ("e.xls", b"not a workbook".to_vec()),
        ("f.ods", zip_of(&[("content.xml", b"<broken")])),
        ("g.xlsx", workbook("<row r=\"1\"><c r=\"A1\"><v>1</c></row>")),
    ];
    for (name, bytes) in files {
        let id = f.attach(name, &bytes);
        let said = f.refused(&id);
        assert!(said.len() < 300 && !said.contains("panicked"), "{name}: {said}");
    }
    let id = f.attach("ok.docx", &docx_body("<w:p><w:r><w:t>fine</w:t></w:r></w:p>"));
    assert!(f.read(&id, json!({})).contains("fine"));
}

#[test]
fn a_link_in_a_file_cannot_reach_outside_it() {
    let mut f = fixture();
    let slide_xml = slide(r#"<p:pic><a:blip r:embed="rId2"/></p:pic><p:pic><a:blip r:embed="rId3"/></p:pic>"#);
    let deck = zip_of(&[
        ("ppt/presentation.xml", br#"<p:presentation xmlns:p="p" xmlns:r="r"><p:sldId r:id="rId1"/></p:presentation>"#),
        ("ppt/_rels/presentation.xml.rels", relations(&[("rId1", "slides/slide1.xml")]).as_bytes()),
        ("ppt/slides/slide1.xml", slide_xml.as_bytes()),
        ("ppt/slides/_rels/slide1.xml.rels", relations(&[("rId2", "../../../../../../etc/passwd.png"), ("rId3", "https://a.test/x.png")]).as_bytes()),
    ]);
    let id = f.attach("deck.pptx", &deck);
    for picture in [1, 2] {
        let seen = raw(&mut f, &id, picture);
        assert_eq!(seen["isError"], true, "{seen}");
    }
}
