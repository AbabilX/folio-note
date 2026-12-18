use serde_json::{Value, json};

const ALIGNMENTS: [&str; 3] = ["left", "center", "right"];
const MAX_WIDTH: u64 = 10_000;

pub struct AttachmentLink<'a> {
    pub id: &'a str,
    pub width: Option<u64>,
    pub align: Option<&'static str>,
}

pub fn read_href(href: &str) -> Option<AttachmentLink<'_>> {
    let rest = href.strip_prefix("attachment:")?;
    let (id, fragment) = rest.split_once('#').unwrap_or((rest, ""));
    let id = id.trim();
    if id.is_empty() {
        return None;
    }
    let mut link = AttachmentLink { id, width: None, align: None };
    for part in fragment.split('&') {
        match part.split_once('=') {
            Some(("w", value)) => link.width = read_width(value),
            Some(("a", value)) => link.align = ALIGNMENTS.into_iter().find(|known| *known == value),
            _ => {}
        }
    }
    Some(link)
}

pub fn layout_attrs(link: &AttachmentLink, title: Option<&str>) -> [(&'static str, Value); 3] {
    let caption = title.and_then(clean_caption);
    [("width", json!(link.width)), ("align", json!(link.align)), ("caption", json!(caption))]
}

pub fn write_href(block: &Value, id: &str) -> String {
    let mut parts = Vec::new();
    if let Some(width) = block_width(block) {
        parts.push(format!("w={width}"));
    }
    if let Some(align) = block_align(block) {
        parts.push(format!("a={align}"));
    }
    if parts.is_empty() { format!("attachment:{id}") } else { format!("attachment:{id}#{}", parts.join("&")) }
}

pub fn block_caption(block: &Value) -> Option<String> {
    block.get("attrs")?.get("caption")?.as_str().and_then(clean_caption)
}

fn block_width(block: &Value) -> Option<u64> {
    let width = block.get("attrs")?.get("width")?.as_f64()?.round();
    (width >= 1.0).then_some(width as u64).filter(valid_width)
}

fn block_align(block: &Value) -> Option<&'static str> {
    let align = block.get("attrs")?.get("align")?.as_str()?;
    ALIGNMENTS.into_iter().find(|known| *known == align)
}

fn read_width(value: &str) -> Option<u64> {
    let digits_only = !value.is_empty() && value.bytes().all(|byte| byte.is_ascii_digit());
    if digits_only { value.parse::<u64>().ok().filter(valid_width) } else { None }
}

fn valid_width(width: &u64) -> bool {
    (1..=MAX_WIDTH).contains(width)
}

fn clean_caption(text: &str) -> Option<String> {
    let flat: String = text.chars().map(|character| if character.is_control() { ' ' } else { character }).collect();
    let trimmed = flat.trim();
    (!trimmed.is_empty()).then(|| trimmed.to_string())
}
