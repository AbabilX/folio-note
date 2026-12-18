use serde_json::{Value, json};

pub const PARSE_ERROR: i64 = -32700;
pub const INVALID_REQUEST: i64 = -32600;
pub const METHOD_NOT_FOUND: i64 = -32601;
pub const INVALID_PARAMS: i64 = -32602;

pub enum Incoming {
    Request { id: Value, method: String, params: Value },
    Notification,
    ClientReply,
    Invalid(String),
}

fn is_valid_id(id: &Value) -> bool {
    id.is_string() || id.is_i64() || id.is_u64()
}

pub fn classify(message: &Value) -> Incoming {
    let Some(object) = message.as_object() else {
        return Incoming::Invalid("a message must be one JSON object (batches are not supported)".into());
    };
    let Some(method) = object.get("method").and_then(Value::as_str) else {
        if object.contains_key("result") || object.contains_key("error") {
            return Incoming::ClientReply;
        }
        return Incoming::Invalid("the message has no method".into());
    };
    let Some(id) = object.get("id") else {
        return Incoming::Notification;
    };
    if !is_valid_id(id) {
        return Incoming::Invalid("the id must be a string or an integer".into());
    }
    let params = object.get("params").cloned().unwrap_or_else(|| json!({}));
    Incoming::Request { id: id.clone(), method: method.to_string(), params }
}

pub fn success(id: &Value, result: Value) -> Value {
    json!({ "jsonrpc": "2.0", "id": id, "result": result })
}

pub fn failure(id: &Value, code: i64, message: &str) -> Value {
    json!({ "jsonrpc": "2.0", "id": id, "error": { "code": code, "message": message } })
}
