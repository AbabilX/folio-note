use crate::AttachmentInfo;
use crate::image_layout;
use crate::node;
use serde_json::{Value, json};

const BULB: &str = "💡";

pub fn paragraph(content: Vec<Value>, find_attachment: &dyn Fn(&str) -> Option<AttachmentInfo>) -> Value {
    if let Some(attachment) = attachment_block(&content, find_attachment) {
        return attachment;
    }
    let is_nbsp_only = content.len() == 1 && content[0] == node::text("\u{a0}", &[]);
    node::block("paragraph", if is_nbsp_only { vec![] } else { content })
}

fn attachment_block(content: &[Value], find_attachment: &dyn Fn(&str) -> Option<AttachmentInfo>) -> Option<Value> {
    let (href, title) = shared_link(content)?;
    let link = image_layout::read_href(href)?;
    let attachment = find_attachment(link.id)?;
    let mut attrs = json!({"id": attachment.id, "name": attachment.name, "kind": attachment.kind, "mime": attachment.mime, "size": attachment.size});
    for (name, value) in image_layout::layout_attrs(&link, title) {
        attrs[name] = value;
    }
    Some(node::block_with_attrs("attachment", attrs, vec![]))
}

fn shared_link(content: &[Value]) -> Option<(&str, Option<&str>)> {
    let links: Vec<Option<(&str, Option<&str>)>> = content.iter().map(link_of).collect();
    let first = (*links.first()?)?;
    links.iter().all(|link| link.map(|(href, _)| href) == Some(first.0)).then_some(first)
}

fn link_of(inline: &Value) -> Option<(&str, Option<&str>)> {
    let marks = inline.get("marks")?.as_array()?;
    let link = marks.iter().find(|mark| node::kind(mark) == "link")?;
    Some((node::attr_str(link, "href")?, node::attr_str(link, "title")))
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
