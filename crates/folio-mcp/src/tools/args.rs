use serde_json::Value;

fn as_integer(value: &Value) -> Option<i64> {
    match value {
        Value::Number(number) => number.as_i64(),
        Value::String(text) => text.trim().parse().ok(),
        _ => None,
    }
}

pub fn id(arguments: &Value, key: &str) -> Result<i64, String> {
    optional_integer(arguments, key)?.ok_or_else(|| format!("{key} is required (an integer id)"))
}

pub fn optional_integer(arguments: &Value, key: &str) -> Result<Option<i64>, String> {
    match &arguments[key] {
        Value::Null => Ok(None),
        value => as_integer(value)
            .map(Some)
            .ok_or_else(|| format!("{key} must be an integer")),
    }
}

pub fn text<'a>(arguments: &'a Value, key: &str) -> Result<&'a str, String> {
    optional_text(arguments, key)?.ok_or_else(|| format!("{key} is required (a string)"))
}

pub fn optional_text<'a>(arguments: &'a Value, key: &str) -> Result<Option<&'a str>, String> {
    match &arguments[key] {
        Value::Null => Ok(None),
        Value::String(text) => Ok(Some(text)),
        _ => Err(format!("{key} must be a string")),
    }
}

pub fn optional_bool(arguments: &Value, key: &str) -> Result<Option<bool>, String> {
    match &arguments[key] {
        Value::Null => Ok(None),
        Value::Bool(flag) => Ok(Some(*flag)),
        Value::String(text) if text == "true" || text == "false" => Ok(Some(text == "true")),
        _ => Err(format!("{key} must be true or false")),
    }
}
