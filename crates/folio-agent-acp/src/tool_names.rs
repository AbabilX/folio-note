use folio_agent_protocol::{folio_tool_name, folio_write_tool, is_notes_server};
use serde_json::{Map, Value};

pub struct McpCall {
    pub server: String,
    pub tool: String,
    pub args: Option<Value>,
}

#[derive(Debug, PartialEq)]
pub struct ToolLookup {
    pub server: String,
    pub tool: String,
}

pub fn decoded(value: &Value) -> Value {
    let Some(text) = value.as_str() else { return value.clone() };
    let trimmed = text.trim();
    let looks_encoded = (trimmed.starts_with('"') && trimmed.ends_with('"') && trimmed.len() > 1) || trimmed.starts_with('{') || trimmed.starts_with('[');
    if !looks_encoded {
        return value.clone();
    }
    match serde_json::from_str::<Value>(trimmed) {
        Ok(parsed @ (Value::String(_) | Value::Object(_) | Value::Array(_))) => parsed,
        _ => value.clone(),
    }
}

pub fn decoded_fields(value: &Value) -> Value {
    match value.as_object() {
        Some(fields) => Value::Object(fields.iter().map(|(key, field)| (key.clone(), decoded(field))).collect::<Map<_, _>>()),
        None => decoded(value),
    }
}

fn text_field(obj: &Map<String, Value>, keys: [&str; 3]) -> Option<String> {
    keys.iter().find_map(|key| obj.get(*key)).map(decoded).and_then(|value| value.as_str().map(str::to_string))
}

pub fn mcp_call(call: &Value) -> Option<McpCall> {
    for key in ["rawInput", "args"] {
        let Some(obj) = call[key].as_object() else { continue };
        let server = text_field(obj, ["ServerName", "serverName", "server_name"]);
        let tool = text_field(obj, ["ToolName", "toolName", "tool_name"]);
        if let (Some(server), Some(tool)) = (server, tool) {
            let args = obj.get("Arguments").or_else(|| obj.get("arguments")).map(decoded).filter(|args| !args.is_null());
            return Some(McpCall { server, tool, args });
        }
    }
    None
}

fn lookup_in(text: &str) -> Option<ToolLookup> {
    text.split_whitespace().find_map(|token| {
        let token = token.trim_matches(|c| c == '"' || c == '\'');
        let parts: Vec<&str> = token.split(['/', '\\']).collect();
        let at = parts.len().checked_sub(3)?;
        let file = parts[at + 2].strip_suffix(".json")?;
        if parts[at] != "mcp" || parts[at + 1].is_empty() || file.is_empty() {
            return None;
        }
        Some(ToolLookup { server: parts[at + 1].to_string(), tool: file.to_string() })
    })
}

pub fn path_texts(call: &Value) -> Vec<String> {
    let mut texts: Vec<String> = call["locations"].as_array().into_iter().flatten().filter_map(|spot| spot["path"].as_str().map(str::to_string)).collect();
    for key in ["rawInput", "args"] {
        let fields = call[key].as_object().into_iter().flatten();
        texts.extend(fields.filter_map(|(_, value)| decoded(value).as_str().map(str::to_string)));
    }
    texts
}

pub fn schema_lookup(call: &Value) -> Option<ToolLookup> {
    if mcp_call(call).is_some() {
        return None;
    }
    let title = call["title"].as_str().map(str::to_string);
    title.into_iter().chain(path_texts(call)).find_map(|text| lookup_in(&text))
}

pub fn is_safe_folio_lookup(call: &Value) -> bool {
    let Some(lookup) = schema_lookup(call) else { return false };
    let known = is_notes_server(&lookup.server) && folio_tool_name(&lookup.tool) == Some(lookup.tool.as_str());
    let suffix = format!("/antigravity-cli/mcp/{}/{}.json", lookup.server, lookup.tool);
    let paths: Vec<String> = path_texts(call).into_iter().filter(|text| text.contains('/')).collect();
    let exact = !paths.is_empty() && paths.iter().all(|path| path.starts_with('/') && !path.split('/').any(|part| part == "..") && path.ends_with(&suffix));
    known && exact
}

pub fn names_of(call: &Value) -> Vec<String> {
    if schema_lookup(call).is_some() {
        return Vec::new();
    }
    let mut names: Vec<String> = ["title", "toolCallId"].iter().filter_map(|key| call[key].as_str().map(str::to_string)).collect();
    if let Some(mcp) = mcp_call(call) {
        names.push(format!("{}/{}", mcp.server, mcp.tool));
    }
    if let Some(meta) = call["_meta"].as_object() {
        for owner in meta.values() {
            let mcp = if owner["server_name"].is_null() { &owner["mcp"] } else { owner };
            if let (Some(server), Some(tool)) = (mcp["server_name"].as_str(), mcp["tool_name"].as_str()) {
                names.push(format!("{server}/{tool}"));
            }
        }
    }
    names
}

pub fn folio_tool_of(call: &Value) -> Option<&'static str> {
    let names = names_of(call);
    let write = names.iter().find_map(|name| folio_write_tool(name));
    write.or_else(|| names.iter().find_map(|name| folio_tool_name(name)))
}

#[cfg(test)]
#[path = "tool_names_tests.rs"]
mod tests;
