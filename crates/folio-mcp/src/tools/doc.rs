use super::Context;

mod genui_check;
mod link_check;
use folio_markdown::{AttachmentInfo, doc_to_markdown, doc_to_text, markdown_to_doc};
use serde_json::{Value, json};

pub fn empty() -> Value {
    json!({ "type": "doc", "content": [] })
}

pub fn parse(content: &str) -> Result<Value, String> {
    if content.trim().is_empty() {
        return Ok(empty());
    }
    serde_json::from_str(content).map_err(|_| "this page's saved content could not be read".to_string())
}

pub fn to_markdown(content: &str) -> Result<String, String> {
    if content.trim().is_empty() {
        return Ok(String::new());
    }
    Ok(doc_to_markdown(&parse(content)?))
}

pub fn to_text(content: &str) -> Result<String, String> {
    if content.trim().is_empty() {
        return Ok(String::new());
    }
    Ok(doc_to_text(&parse(content)?))
}

pub fn attachment_info(context: &Context, reference: &str) -> Option<AttachmentInfo> {
    let id = reference.strip_prefix("attachment:").unwrap_or(reference);
    let attachment = context.store.get_attachment(id, context.files_dir).ok()?;
    Some(AttachmentInfo {
        id: attachment.id,
        name: attachment.name,
        kind: attachment.kind,
        mime: attachment.mime,
        size: attachment.size,
    })
}

pub fn from_markdown(context: &Context, markdown: &str) -> Value {
    markdown_to_doc(markdown, &|reference| attachment_info(context, reference))
}

/// What an agent should look at again after a write: links to nothing and widgets that cannot be drawn.
pub fn check_note(context: &Context, before: &str, after: &str) -> String {
    link_check::note(context, before, after) + &genui_check::note(before, after)
}

fn blocks(doc: &Value) -> Vec<Value> {
    doc["content"].as_array().cloned().unwrap_or_default()
}

pub fn append(base: &Value, extra: &Value) -> Value {
    let mut all = blocks(base);
    all.extend(blocks(extra));
    let mut joined = base.clone();
    if !joined.is_object() {
        joined = empty();
    }
    joined["type"] = json!("doc");
    joined["content"] = Value::Array(all);
    joined
}

pub fn to_content(doc: &Value) -> String {
    doc.to_string()
}

#[cfg(test)]
mod tests {
    use super::{append, parse};
    use serde_json::json;

    #[test]
    fn empty_content_is_an_empty_doc() {
        assert_eq!(parse("").unwrap(), json!({"type": "doc", "content": []}));
        assert!(parse("{broken").is_err());
    }

    #[test]
    fn append_joins_blocks_in_order() {
        let first = json!({"type": "doc", "content": [{"type": "paragraph"}]});
        let second = json!({"type": "doc", "content": [{"type": "heading"}]});
        let joined = append(&first, &second);
        assert_eq!(joined["content"][0]["type"], "paragraph");
        assert_eq!(joined["content"][1]["type"], "heading");
    }
}
