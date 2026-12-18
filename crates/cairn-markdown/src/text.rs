use crate::node;
use serde_json::Value;

pub fn convert(doc: &Value) -> String {
    let mut lines = Vec::new();
    collect(doc, &mut lines);
    lines.join("\n")
}

fn collect(block: &Value, lines: &mut Vec<String>) {
    let text = match node::kind(block) {
        "paragraph" | "heading" | "callout" | "codeBlock" => inline_text(node::children(block)),
        "text" => node::text_value(block).to_string(),
        "attachment" => node::attr_str(block, "name").unwrap_or("").to_string(),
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
            _ => node::text_value(inline),
        })
        .collect()
}
