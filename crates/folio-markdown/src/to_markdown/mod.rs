mod blocks;
mod escape;
mod inline;
mod inline_items;
mod layout_blocks;
mod lists;
mod marks;
mod tables;

use crate::node;
use serde_json::Value;

pub fn is_blank_doc(blocks: &[Value]) -> bool {
    let only_empty_paragraph = blocks.len() == 1 && node::kind(&blocks[0]) == "paragraph" && node::children(&blocks[0]).is_empty();
    blocks.is_empty() || only_empty_paragraph
}

pub fn top_level_pieces(blocks: &[Value]) -> Vec<(usize, String)> {
    blocks::rendered_pieces(blocks)
}

pub fn convert(doc: &Value) -> String {
    let blocks = node::children(doc);
    if is_blank_doc(blocks) {
        return String::new();
    }
    let markdown = blocks::render_blocks(blocks, false);
    if markdown.is_empty() { markdown } else { markdown + "\n" }
}
