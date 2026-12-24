mod callout_marker;
mod colors;
mod image_layout;
mod lines;
mod mark;
mod node;
mod splice;
mod text;
mod to_doc;
mod to_markdown;

pub use lines::{BlockLines, block_lines};
pub use splice::{LineEdit, replace_lines};

use serde_json::Value;

pub struct AttachmentInfo {
    pub id: String,
    pub name: String,
    pub kind: String,
    pub mime: String,
    pub size: i64,
}

pub fn markdown_to_doc(markdown: &str, find_attachment: &dyn Fn(&str) -> Option<AttachmentInfo>) -> Value {
    to_doc::convert(markdown, find_attachment)
}

pub fn doc_to_markdown(doc: &Value) -> String {
    to_markdown::convert(doc)
}

pub fn doc_to_text(doc: &Value) -> String {
    text::convert(doc)
}
