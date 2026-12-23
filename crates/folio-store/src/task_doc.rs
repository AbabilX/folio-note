use serde_json::Value;

const ITEM: &str = "taskItem";

fn kind(node: &Value) -> &str {
    node["type"].as_str().unwrap_or_default()
}

pub fn blocks(node: &Value) -> &[Value] {
    node["content"].as_array().map(Vec::as_slice).unwrap_or_default()
}

fn collect<'a>(node: &'a Value, found: &mut Vec<&'a Value>) {
    if kind(node) == ITEM {
        found.push(node);
    }
    blocks(node).iter().for_each(|child| collect(child, found));
}

pub fn task_items(doc: &Value) -> Vec<&Value> {
    let mut found = Vec::new();
    collect(doc, &mut found);
    found
}

pub fn task_item_mut<'a>(node: &'a mut Value, remaining: &mut usize) -> Option<&'a mut Value> {
    if kind(node) == ITEM {
        if *remaining == 0 {
            return Some(node);
        }
        *remaining -= 1;
    }
    let children = node.get_mut("content")?.as_array_mut()?;
    children.iter_mut().find_map(|child| task_item_mut(child, remaining))
}

pub fn own_paragraph(item: &Value) -> Option<&Value> {
    blocks(item).iter().find(|child| kind(child) == "paragraph")
}

pub fn own_paragraph_mut(item: &mut Value) -> Option<&mut Value> {
    item.get_mut("content")?.as_array_mut()?.iter_mut().find(|child| kind(child) == "paragraph")
}

pub fn item_text(item: &Value) -> String {
    own_paragraph(item).map(folio_markdown::doc_to_text).unwrap_or_default()
}

pub fn is_done(item: &Value) -> bool {
    item["attrs"]["checked"].as_bool().unwrap_or(false)
}

pub fn is_empty_paragraph(block: &Value) -> bool {
    kind(block) == "paragraph" && blocks(block).is_empty()
}

pub fn is_task_list(block: &Value) -> bool {
    kind(block) == "taskList"
}
