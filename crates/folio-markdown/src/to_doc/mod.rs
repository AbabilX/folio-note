mod autolink;
mod builder;
mod columns;
mod dialect;
mod events;
mod highlight;
mod html_marks;
mod inline;
mod lists;
mod pieces;
mod special_blocks;
mod tables;
mod toggles;

use crate::AttachmentInfo;
use crate::node;
use pulldown_cmark::{Options, Parser};
use serde_json::Value;

type FindAttachment<'a> = &'a dyn Fn(&str) -> Option<AttachmentInfo>;

fn blocks_of(markdown: &str, find_attachment: FindAttachment) -> Vec<Value> {
    let options = Options::ENABLE_TABLES | Options::ENABLE_STRIKETHROUGH | Options::ENABLE_TASKLISTS | Options::ENABLE_MATH;
    let markdown = dialect::normalize(markdown);
    let mut builder = builder::Builder::new(find_attachment);
    for (event, range) in Parser::new_ext(&markdown, options).into_offset_iter() {
        let after_backslash = range.start > 0 && markdown.as_bytes()[range.start - 1] == b'\\';
        let source_slice = markdown.get(range).unwrap_or("");
        events::handle(&mut builder, event, source_slice, after_backslash);
    }
    builder.finish_blocks()
}

fn column_node(markdown: &str, find_attachment: FindAttachment) -> Value {
    let mut blocks = blocks_of(markdown, find_attachment);
    if blocks.is_empty() {
        blocks.push(node::block("paragraph", vec![]));
    }
    node::block("column", blocks)
}

pub fn convert(markdown: &str, find_attachment: FindAttachment) -> Value {
    let mut blocks = Vec::new();
    for segment in columns::split(markdown) {
        match segment {
            columns::Segment::Text(text) => blocks.extend(blocks_of(&text, find_attachment)),
            columns::Segment::Columns(bodies) => {
                let cells = bodies.iter().map(|body| column_node(body, find_attachment)).collect();
                blocks.push(node::block("columns", cells));
            }
        }
    }
    if blocks.is_empty() {
        blocks.push(node::block("paragraph", vec![]));
    }
    node::block("doc", blocks)
}
