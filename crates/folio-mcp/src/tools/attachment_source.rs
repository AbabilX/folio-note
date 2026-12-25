use super::{Context, args, doc};
use folio_store::Attachment;
use serde_json::Value;
use std::io::Read;
use std::path::PathBuf;

const ID_LENGTH: usize = 64;

fn clean_id(raw: &str) -> Result<&str, String> {
    let id = raw.trim().strip_prefix("attachment:").unwrap_or(raw.trim());
    let id = id.split('#').next().unwrap_or_default();
    let valid = id.len() == ID_LENGTH && id.bytes().all(|byte| byte.is_ascii_digit() || (b'a'..=b'f').contains(&byte));
    if valid { Ok(id) } else { Err("attachment_id must be an attachment id from read_page, like attachment:<id> (64 hex characters)".to_string()) }
}

fn page_mentions(content: &Value, id: &str) -> bool {
    let mut pending = vec![content];
    while let Some(value) = pending.pop() {
        match value {
            Value::Array(items) => pending.extend(items),
            Value::Object(map) => {
                let is_it = map.get("type").and_then(Value::as_str) == Some("attachment")
                    && map.get("attrs").and_then(|attrs| attrs.get("id")).and_then(Value::as_str) == Some(id);
                if is_it {
                    return true;
                }
                pending.extend(map.values());
            }
            _ => {}
        }
    }
    false
}

fn from_file_node(context: &Context, node_id: i64) -> Result<Attachment, String> {
    let node = context.store.get_node(node_id)?;
    if node.kind != "file" {
        return Err(format!("{} {node_id} is not a file; give page_id and attachment_id for a file shown on a page", node.kind));
    }
    let id = node.attachment_id.ok_or("this file has no stored content")?;
    context.store.get_attachment(&id, context.files_dir)
}

fn from_page(context: &Context, arguments: &Value) -> Result<Attachment, String> {
    let (Some(page_id), Some(raw)) = (args::optional_integer(arguments, "page_id")?, args::optional_text(arguments, "attachment_id")?) else {
        return Err("give page_id and attachment_id (from read_page), or node_id for a file item; one of these is required".to_string());
    };
    let id = clean_id(raw)?;
    let page = context.store.get_page(page_id)?;
    if !page_mentions(&doc::parse(&page.content)?, id) {
        return Err(format!("attachment {id} is not on page {page_id}"));
    }
    context.store.get_attachment(id, context.files_dir)
}

pub fn locate(context: &Context, arguments: &Value) -> Result<Attachment, String> {
    match args::optional_integer(arguments, "node_id")? {
        Some(node_id) => from_file_node(context, node_id),
        None => from_page(context, arguments),
    }
}

pub fn stored_file(context: &Context, attachment: &Attachment) -> Result<(PathBuf, u64), String> {
    let path = PathBuf::from(&attachment.path);
    let unreadable = || "the stored file cannot be read".to_string();
    let metadata = std::fs::symlink_metadata(&path).map_err(|_| unreadable())?;
    if !metadata.is_file() {
        return Err("the stored file is not a regular file, so it was not read".to_string());
    }
    let inside = path.canonicalize().ok().zip(context.files_dir.canonicalize().ok()).is_some_and(|(file, store)| file.starts_with(store));
    if !inside {
        return Err("the stored file is outside Folio Note's file store, so it was not read".to_string());
    }
    Ok((path, metadata.len()))
}

pub fn read_limited(path: &PathBuf, limit: usize) -> Result<Vec<u8>, String> {
    let file = std::fs::File::open(path).map_err(|_| "the stored file cannot be read".to_string())?;
    let mut bytes = Vec::new();
    file.take(limit as u64 + 1).read_to_end(&mut bytes).map_err(|_| "the stored file cannot be read".to_string())?;
    if bytes.len() > limit {
        return Err("the stored file is larger than its recorded size, so it was not read".to_string());
    }
    Ok(bytes)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn accepts_plain_and_link_forms_of_an_id() {
        let id = "a".repeat(64);
        assert_eq!(clean_id(&id).unwrap(), id);
        assert_eq!(clean_id(&format!("attachment:{id}#w=300&a=left")).unwrap(), id);
    }

    #[test]
    fn refuses_anything_that_is_not_a_hash() {
        for bad in ["", "../etc/passwd", "ABC", &"g".repeat(64), &"a".repeat(63), &"A".repeat(64)] {
            assert!(clean_id(bad).is_err(), "{bad}");
        }
    }

    #[test]
    fn finds_attachments_nested_in_blocks() {
        let content = json!({"type": "doc", "content": [{"type": "column", "content": [{"type": "attachment", "attrs": {"id": "x1"}}]}]});
        assert!(page_mentions(&content, "x1"));
        assert!(!page_mentions(&content, "x2"));
        let text_only = json!({"type": "doc", "content": [{"type": "paragraph", "attrs": {"id": "x1"}}]});
        assert!(!page_mentions(&text_only, "x1"));
    }
}
