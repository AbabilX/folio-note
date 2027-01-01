use super::schemas::{id_field, text_field, tool};
use serde_json::{Value, json};

pub fn make_tools() -> Vec<Value> {
    vec![tool(
        "draw_picture",
        "Draw a picture yourself and add it to the end of a page as a PNG image: an icon, illustration, poster, logo, map or chart. You write the drawing as SVG. It cannot make photos. Give it its own background, so it looks right in dark themes. Pictures inside the SVG, scripts and animation are left out. For flowcharts prefer a ```mermaid block in the page.",
        json!({
            "page_id": id_field("Page to add the picture to."),
            "name": text_field("What the picture shows, in a few words. It becomes the file name."),
            "svg": text_field("One complete <svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 800 600\">…</svg>, at most 200,000 bytes. The PNG is 1600 pixels on its longer side.")
        }),
        &["page_id", "name", "svg"],
        false,
    ),
    tool(
        "make_pdf",
        "Make a PDF of a page as it looks in Folio Note (tables, pictures, math, diagrams, Bangla) and save it as a file next to the page. To make a PDF of new content, write it in a page first. Folio Note has to be open. Call it on its own, not in a batch.",
        json!({ "page_id": id_field("Page to make the PDF of.") }),
        &["page_id"],
        false,
    )]
}
