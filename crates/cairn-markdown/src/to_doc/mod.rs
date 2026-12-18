mod autolink;
mod builder;
mod events;
mod highlight;
mod inline;
mod lists;
mod pieces;
mod special_blocks;
mod tables;
mod underline;

use crate::AttachmentInfo;
use pulldown_cmark::{Options, Parser};
use serde_json::Value;

pub fn convert(markdown: &str, find_attachment: &dyn Fn(&str) -> Option<AttachmentInfo>) -> Value {
    let options = Options::ENABLE_TABLES | Options::ENABLE_STRIKETHROUGH | Options::ENABLE_TASKLISTS;
    let mut builder = builder::Builder::new(find_attachment);
    for (event, range) in Parser::new_ext(markdown, options).into_offset_iter() {
        let after_backslash = range.start > 0 && markdown.as_bytes()[range.start - 1] == b'\\';
        let source_slice = markdown.get(range).unwrap_or("");
        events::handle(&mut builder, event, source_slice, after_backslash);
    }
    builder.finish()
}
