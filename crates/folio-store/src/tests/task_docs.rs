use super::{first_space, new_store};
use crate::{Node, Store, TaskEntry};
use serde_json::{Value, json};

pub fn text(value: &str) -> Value {
    json!({ "type": "text", "text": value })
}

pub fn marked(value: &str, mark: &str) -> Value {
    json!({ "type": "text", "text": value, "marks": [{ "type": mark }] })
}

pub fn paragraph(inline: Vec<Value>) -> Value {
    json!({ "type": "paragraph", "content": inline })
}

pub fn item(done: bool, blocks: Vec<Value>) -> Value {
    json!({ "type": "taskItem", "attrs": { "checked": done }, "content": blocks })
}

pub fn task(value: &str) -> Value {
    item(false, vec![paragraph(vec![text(value)])])
}

pub fn list(items: Vec<Value>) -> Value {
    block("taskList", items)
}

pub fn block(kind: &str, content: Vec<Value>) -> Value {
    json!({ "type": kind, "content": content })
}

pub fn doc(blocks: Vec<Value>) -> String {
    block("doc", blocks).to_string()
}

pub fn page_with(store: &Store, title: &str, blocks: Vec<Value>) -> Node {
    let page = store.create_node(first_space(store), None, "page", title, None).unwrap();
    store.save_page(page.id, &doc(blocks)).unwrap();
    page
}

pub fn store_with(blocks: Vec<Value>) -> (Store, i64) {
    let store = new_store();
    let id = page_with(&store, "Home", blocks).id;
    (store, id)
}

pub fn saved(store: &Store, id: i64) -> Value {
    serde_json::from_str(&store.get_page(id).unwrap().content).unwrap()
}

pub fn texts(entries: &[TaskEntry]) -> Vec<&str> {
    entries.iter().map(|entry| entry.text.as_str()).collect()
}
