use crate::lines::{BlockLines, block_lines};
use crate::{AttachmentInfo, doc_to_markdown, markdown_to_doc, node};
use serde_json::{Value, json};

pub struct LineEdit {
    pub doc: Value,
    pub first_block: usize,
    pub block_count: usize,
}

fn touches(span: &BlockLines, start: usize, remove: usize) -> bool {
    let end = span.first_line + span.line_count;
    if remove == 0 {
        let before = start.checked_sub(1).is_some_and(|line| line >= span.first_line && line < end);
        return before || (start >= span.first_line && start < end);
    }
    span.first_line < start + remove && start < end
}

fn new_blocks(region: &str, find_attachment: &dyn Fn(&str) -> Option<AttachmentInfo>) -> Vec<Value> {
    if region.trim().is_empty() {
        return Vec::new();
    }
    node::children(&markdown_to_doc(region, find_attachment)).to_vec()
}

fn region_text(lines: &[&str], from: usize, to: usize, start: usize, remove: usize, new_lines: &[String]) -> String {
    let mut region: Vec<&str> = lines[from..start].to_vec();
    region.extend(new_lines.iter().map(String::as_str));
    region.extend(lines[(start + remove).min(to)..to].iter().copied());
    region.join("\n")
}

pub fn replace_lines(
    doc: &Value,
    start: usize,
    remove: usize,
    new_lines: &[String],
    find_attachment: &dyn Fn(&str) -> Option<AttachmentInfo>,
) -> LineEdit {
    let markdown = doc_to_markdown(doc);
    let lines: Vec<&str> = if markdown.is_empty() { Vec::new() } else { markdown.trim_end_matches('\n').split('\n').collect() };
    let start = start.min(lines.len());
    let remove = remove.min(lines.len() - start);
    let spans = block_lines(doc);
    let touched: Vec<&BlockLines> = spans.iter().filter(|span| touches(span, start, remove)).collect();
    let (from, to, first_block, last_block) = match (touched.first(), touched.last()) {
        (Some(first), Some(last)) => (
            first.first_line.min(start),
            (last.first_line + last.line_count).max(start + remove),
            first.block,
            last.block + 1,
        ),
        _ => {
            let position = spans.iter().filter(|span| span.first_line < start).map(|span| span.block + 1).max().unwrap_or(0);
            let position = if lines.is_empty() { 0 } else { position };
            (start, start + remove, position, position)
        }
    };
    let replacement = new_blocks(&region_text(&lines, from, to, start, remove, new_lines), find_attachment);
    let block_count = replacement.len();
    let mut blocks = if lines.is_empty() { Vec::new() } else { node::children(doc).to_vec() };
    blocks.splice(first_block..last_block, replacement);
    let mut edited = if doc.is_object() { doc.clone() } else { json!({}) };
    edited["type"] = json!("doc");
    edited["content"] = Value::Array(blocks);
    LineEdit { doc: edited, first_block, block_count }
}
