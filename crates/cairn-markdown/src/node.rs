use crate::mark::Mark;
use serde_json::{Map, Value};

pub fn block(kind: &str, content: Vec<Value>) -> Value {
    let mut node = Map::new();
    node.insert("type".into(), kind.into());
    if !content.is_empty() {
        node.insert("content".into(), content.into());
    }
    Value::Object(node)
}

pub fn block_with_attrs(kind: &str, attrs: Value, content: Vec<Value>) -> Value {
    let mut node = block(kind, content);
    if let Value::Object(fields) = &mut node {
        fields.insert("attrs".into(), attrs);
    }
    node
}

pub fn text(text: &str, marks: &[Mark]) -> Value {
    let mut node = Map::new();
    node.insert("type".into(), "text".into());
    node.insert("text".into(), text.into());
    if !marks.is_empty() {
        node.insert("marks".into(), marks.iter().map(Mark::to_json).collect::<Vec<Value>>().into());
    }
    Value::Object(node)
}

pub fn kind(node: &Value) -> &str {
    node.get("type").and_then(Value::as_str).unwrap_or("")
}

pub fn children(node: &Value) -> &[Value] {
    node.get("content").and_then(Value::as_array).map(Vec::as_slice).unwrap_or(&[])
}

pub fn attr_str<'a>(node: &'a Value, name: &str) -> Option<&'a str> {
    node.get("attrs")?.get(name)?.as_str()
}

pub fn text_value(node: &Value) -> &str {
    node.get("text").and_then(Value::as_str).unwrap_or("")
}

pub fn marks_of(node: &Value) -> Vec<Mark> {
    let marks = node.get("marks").and_then(Value::as_array).map(Vec::as_slice).unwrap_or(&[]);
    crate::mark::sorted_marks(&marks.iter().filter_map(Mark::from_json).collect::<Vec<_>>())
}
