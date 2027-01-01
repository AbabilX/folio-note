mod common;

use common::{Folio, first_number};
use serde_json::json;

const APPLE: &str = r##"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><rect width="200" height="100" fill="#fff"/><circle cx="100" cy="50" r="40" fill="#f00"/></svg>"##;

fn page(folio: &mut Folio) -> i64 {
    let space = folio.home_space();
    first_number(&folio.ok("create_page", json!({"space_id": space, "title": "Fruit", "markdown": "Apples"})))
}

fn attachment_id(said: &str) -> String {
    said.rsplit("Attachment id: ").next().unwrap().trim().to_string()
}

/// Width and height from the PNG header.
fn size_of(png: &[u8]) -> (u32, u32) {
    let number = |at: usize| u32::from_be_bytes(png[at..at + 4].try_into().unwrap());
    (number(16), number(20))
}

fn saved_picture(folio: &Folio, said: &str) -> Vec<u8> {
    let attachment = folio.store().get_attachment(&attachment_id(said), &folio.data_dir.join("files")).unwrap();
    assert_eq!((attachment.kind.as_str(), attachment.mime.as_str()), ("image", "image/png"));
    std::fs::read(attachment.path).unwrap()
}

#[test]
fn a_drawing_is_saved_as_a_png_in_the_page() {
    let mut folio = Folio::started();
    let page = page(&mut folio);
    let said = folio.ok("draw_picture", json!({"page_id": page, "name": "Red apple", "svg": APPLE}));
    assert!(said.contains("Red apple.png") && said.contains("Fruit"), "{said}");
    let png = saved_picture(&folio, &said);
    assert!(png.starts_with(b"\x89PNG"));
    assert_eq!(size_of(&png), (1600, 800));
    let text = folio.ok("read_page", json!({"page_id": page}));
    assert!(text.contains("Apples") && text.contains(&attachment_id(&said)), "{text}");
}

#[test]
fn the_size_stays_within_limits_for_any_shape() {
    let mut folio = Folio::started();
    let page = page(&mut folio);
    for (view_box, size) in [("0 0 1 1", (1600, 1600)), ("0 0 100000 10", (1600, 1)), ("0 0 10 100000", (1, 1600)), ("0 0 1e30 1e30", (1600, 1600))] {
        let svg = format!(r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view_box}"><rect width="5" height="5"/></svg>"#);
        let said = folio.ok("draw_picture", json!({"page_id": page, "name": "x", "svg": svg}));
        assert_eq!(size_of(&saved_picture(&folio, &said)), size, "{view_box}");
    }
}

#[test]
fn bangla_and_english_words_are_drawn() {
    let mut folio = Folio::started();
    let page = page(&mut folio);
    let svg = |text: &str| format!(r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 60"><text x="10" y="40" font-size="30" font-family="sans-serif">{text}</text></svg>"#);
    let mut pictures = Vec::new();
    for text in ["", "Hello", "আমার সোনার বাংলা"] {
        let said = folio.ok("draw_picture", json!({"page_id": page, "name": "t", "svg": svg(text)}));
        pictures.push(saved_picture(&folio, &said));
    }
    assert!(pictures[0] != pictures[1] && pictures[1] != pictures[2] && pictures[0] != pictures[2]);
}

#[test]
fn files_of_this_computer_never_get_into_a_drawing() {
    let mut folio = Folio::started();
    let page = page(&mut folio);
    let secret = folio.data_dir.join("secret.svg");
    std::fs::write(&secret, APPLE).unwrap();
    let around = |inside: &str| format!(r#"<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 200 100">{inside}</svg>"#);
    let empty = folio.ok("draw_picture", json!({"page_id": page, "name": "a", "svg": around("")}));
    let empty = saved_picture(&folio, &empty);
    for href in [secret.to_string_lossy().into_owned(), format!("file://{}", secret.display()), "https://example.com/a.png".into()] {
        let svg = around(&format!(r#"<image xlink:href="{href}" width="200" height="100"/>"#));
        let said = folio.ok("draw_picture", json!({"page_id": page, "name": "a", "svg": svg}));
        assert!(saved_picture(&folio, &said) == empty, "{href} was drawn");
    }
    let entity = format!(r#"<!DOCTYPE svg [<!ENTITY x SYSTEM "file://{}">]>{}"#, secret.display(), around("<text>&x;</text>"));
    let _ = folio.call("draw_picture", json!({"page_id": page, "name": "a", "svg": entity}));
}

#[test]
fn broken_or_heavy_drawings_are_refused_and_nothing_is_added() {
    let mut folio = Folio::started();
    let page = page(&mut folio);
    let before = folio.ok("read_page", json!({"page_id": page}));
    let bomb: String = (1..12).map(|n| format!(r##"<g id="g{n}">{}</g>"##, format!(r##"<use href="#g{}"/>"##, n - 1).repeat(10))).collect();
    let bomb = format!(r#"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><defs><rect id="g0" width="1" height="1"/>{bomb}</defs><use href="\#g11"/></svg>"#).replace("\\#", "#");
    for svg in ["", "hello", "<svg", "<html></html>", &"x".repeat(300_000), &bomb] {
        folio.refused("draw_picture", json!({"page_id": page, "name": "a", "svg": svg}));
    }
    folio.refused("draw_picture", json!({"page_id": page, "name": " ", "svg": APPLE}));
    folio.refused("draw_picture", json!({"page_id": 9999, "name": "a", "svg": APPLE}));
    assert_eq!(folio.ok("read_page", json!({"page_id": page})), before);
    folio.ok("lock_page", json!({"page_id": page}));
    folio.refused("draw_picture", json!({"page_id": page, "name": "a", "svg": APPLE}));
}

#[test]
fn a_name_cannot_point_to_another_folder() {
    let mut folio = Folio::started();
    let page = page(&mut folio);
    let said = folio.ok("draw_picture", json!({"page_id": page, "name": "../../evil.svg", "svg": APPLE}));
    assert!(!said.contains(".."), "{said}");
    saved_picture(&folio, &said);
}
