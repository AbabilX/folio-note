use crate::node;
use crate::to_markdown;
use serde_json::Value;

#[derive(Debug, Clone, PartialEq)]
pub struct BlockLines {
    pub block: usize,
    pub first_line: usize,
    pub line_count: usize,
}

pub fn block_lines(doc: &Value) -> Vec<BlockLines> {
    let blocks = node::children(doc);
    if to_markdown::is_blank_doc(blocks) {
        return Vec::new();
    }
    let mut spans = Vec::new();
    let mut next_line = 0;
    for (block, rendered) in to_markdown::top_level_pieces(blocks) {
        let line_count = rendered.split('\n').count();
        spans.push(BlockLines { block, first_line: next_line, line_count });
        next_line += line_count + 1;
    }
    spans
}
