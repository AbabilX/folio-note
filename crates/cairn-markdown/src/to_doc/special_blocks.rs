use crate::AttachmentInfo;
use crate::node;
use serde_json::{Value, json};

const BULB: &str = "💡";

pub fn paragraph(content: Vec<Value>, find_attachment: &dyn Fn(&str) -> Option<AttachmentInfo>) -> Value {
    if let Some(attachment) = attachment_id(&content).and_then(find_attachment) {
        let attrs = json!({"id": attachment.id, "name": attachment.name, "kind": attachment.kind, "mime": attachment.mime, "size": attachment.size});
        return node::block_with_attrs("attachment", attrs, vec![]);
    }
    let is_nbsp_only = content.len() == 1 && content[0] == node::text("\u{a0}", &[]);
    node::block("paragraph", if is_nbsp_only { vec![] } else { content })
}

fn attachment_id(content: &[Value]) -> Option<&str> {
    let hrefs: Vec<Option<&str>> = content.iter().map(link_href).collect();
    let first = (*hrefs.first()?)?;
    let id = first.strip_prefix("attachment:")?.trim();
    (hrefs.iter().all(|href| *href == Some(first)) && !id.is_empty()).then_some(id)
}

fn link_href(inline: &Value) -> Option<&str> {
    let marks = inline.get("marks")?.as_array()?;
    let link = marks.iter().find(|mark| node::kind(mark) == "link")?;
    node::attr_str(link, "href")
}

pub fn quote(mut children: Vec<Value>) -> Vec<Value> {
    if let Some(callout_content) = children.first().and_then(callout_content) {
        let callout = node::block("callout", callout_content);
        children.remove(0);
        if children.is_empty() {
            return vec![callout];
        }
        return vec![callout, node::block("blockquote", children)];
    }
    if children.is_empty() {
        children.push(node::block("paragraph", vec![]));
    }
    vec![node::block("blockquote", children)]
}

fn callout_content(first: &Value) -> Option<Vec<Value>> {
    if node::kind(first) != "paragraph" {
        return None;
    }
    let mut content = node::children(first).to_vec();
    let first_text = content.first()?;
    let text = first_text.get("text")?.as_str()?;
    let rest = text.strip_prefix(BULB)?;
    let rest = match rest.chars().next() {
        None => "",
        Some(' ') | Some('\n') => &rest[1..],
        Some(_) => return None,
    };
    if rest.is_empty() {
        content.remove(0);
    } else {
        content[0]["text"] = rest.into();
    }
    Some(content)
}
