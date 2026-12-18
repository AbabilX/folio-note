use crate::image_layout;
use crate::node;
use serde_json::Value;

pub fn convert(doc: &Value) -> String {
    let mut lines = Vec::new();
    collect(doc, &mut lines);
    lines.join("\n")
}

fn collect(block: &Value, lines: &mut Vec<String>) {
    let text = match node::kind(block) {
        "paragraph" | "heading" | "callout" | "codeBlock" | "detailsSummary" => inline_text(node::children(block)),
        "mathBlock" => node::attr_str(block, "latex").unwrap_or("").to_string(),
        "text" => node::text_value(block).to_string(),
        "attachment" => attachment_text(block),
        _ => {
            node::children(block).iter().for_each(|child| collect(child, lines));
            return;
        }
    };
    if !text.is_empty() {
        lines.push(text);
    }
}

fn inline_text(nodes: &[Value]) -> String {
    nodes
        .iter()
        .map(|inline| match node::kind(inline) {
            "hardBreak" => "\n",
            "mathInline" => node::attr_str(inline, "latex").unwrap_or(""),
            _ => node::text_value(inline),
        })
        .collect()
}

fn attachment_text(block: &Value) -> String {
    let name = node::attr_str(block, "name").unwrap_or("");
    match image_layout::block_caption(block) {
        Some(caption) => format!("{name} — {caption}"),
        None => name.to_string(),
    }
}
