mod blocks;
mod escape;
mod inline;
mod inline_items;
mod lists;
mod marks;
mod tables;

use crate::node;
use serde_json::Value;

pub fn convert(doc: &Value) -> String {
    let blocks = node::children(doc);
    let only_empty_paragraph = blocks.len() == 1 && node::kind(&blocks[0]) == "paragraph" && node::children(&blocks[0]).is_empty();
    if blocks.is_empty() || only_empty_paragraph {
        return String::new();
    }
    let markdown = blocks::render_blocks(blocks, false);
    if markdown.is_empty() { markdown } else { markdown + "\n" }
}
