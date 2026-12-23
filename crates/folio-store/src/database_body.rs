use serde_json::Value;

const PREVIEW_CHARS: usize = 140;

#[derive(Default)]
pub struct BodySummary {
    pub preview: String,
    pub image: Option<String>,
}

fn children(node: &Value) -> &[Value] {
    node.get("content").and_then(Value::as_array).map(Vec::as_slice).unwrap_or_default()
}

fn is_attachment(node: &Value) -> bool {
    node.get("type").and_then(Value::as_str) == Some("attachment")
}

fn image_id(node: &Value) -> Option<&str> {
    let attrs = node.get("attrs").filter(|_| is_attachment(node))?;
    let is_image = attrs.get("kind").and_then(Value::as_str) == Some("image");
    attrs.get("id").and_then(Value::as_str).filter(|id| is_image && !id.is_empty())
}

fn first_image(node: &Value) -> Option<&str> {
    image_id(node).or_else(|| children(node).iter().find_map(first_image))
}

fn add_words(preview: &mut String, text: &str) {
    for word in text.split_whitespace() {
        if preview.chars().count() >= PREVIEW_CHARS {
            return;
        }
        if !preview.is_empty() {
            preview.push(' ');
        }
        preview.push_str(word);
    }
}

fn cut(preview: String) -> String {
    let short: String = preview.chars().take(PREVIEW_CHARS).collect();
    short.trim_end().to_string()
}

fn preview_of(doc: &Value) -> String {
    let mut preview = String::new();
    for block in children(doc).iter().filter(|block| !is_attachment(block)) {
        if preview.chars().count() >= PREVIEW_CHARS {
            break;
        }
        add_words(&mut preview, &folio_markdown::doc_to_text(block));
    }
    cut(preview)
}

pub fn summarise(content: &str) -> BodySummary {
    if content.trim().is_empty() {
        return BodySummary::default();
    }
    match serde_json::from_str::<Value>(content) {
        Ok(doc) => BodySummary { preview: preview_of(&doc), image: first_image(&doc).map(String::from) },
        Err(_) => {
            let mut preview = String::new();
            add_words(&mut preview, content);
            BodySummary { preview: cut(preview), image: None }
        }
    }
}
