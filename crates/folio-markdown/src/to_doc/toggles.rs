use crate::node;
use serde_json::Value;

const OPENING_START: &str = "<details><summary>";
const OPENING_END: &str = "</summary>";
const CLOSING: &str = "</details>";

pub struct ToggleFrame {
    pub summary: String,
    pub blocks: Vec<Value>,
}

pub fn opening_summary(html: &str) -> Option<String> {
    let inside = html.trim().strip_prefix(OPENING_START)?.trim_end().strip_suffix(OPENING_END)?;
    if inside.contains(['<', '\n']) {
        return None;
    }
    Some(decode_summary(inside))
}

pub fn is_closing(html: &str) -> bool {
    html.trim() == CLOSING
}

fn decode_summary(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut rest = text;
    while let Some(start) = rest.find('&') {
        out.push_str(&rest[..start]);
        rest = &rest[start..];
        let entity = [("&lt;", '<'), ("&gt;", '>'), ("&quot;", '"'), ("&#39;", '\''), ("&amp;", '&')]
            .into_iter()
            .find(|(name, _)| rest.starts_with(name));
        match entity {
            Some((name, character)) => {
                out.push(character);
                rest = &rest[name.len()..];
            }
            None => {
                out.push('&');
                rest = &rest[1..];
            }
        }
    }
    out.push_str(rest);
    out
}

pub fn toggle_node(frame: ToggleFrame) -> Value {
    let title = if frame.summary.is_empty() { vec![] } else { vec![node::text(&frame.summary, &[])] };
    let mut content = vec![node::block("detailsSummary", title)];
    if frame.blocks.is_empty() {
        content.push(node::block("paragraph", vec![]));
    }
    content.extend(frame.blocks);
    node::block("details", content)
}
