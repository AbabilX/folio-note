use folio_agent_openrouter::McpTool;
use serde_json::{Value, json};

pub const NAMESPACE: &str = "folio";

/// A message part of the shared history in the words of the Responses API.
fn part(part: &Value) -> Value {
    match part["type"].as_str() {
        Some("image_url") => json!({ "type": "input_image", "image_url": part["image_url"]["url"] }),
        Some("file") => json!({ "type": "input_file", "filename": part["file"]["filename"], "file_data": part["file"]["file_data"] }),
        _ => json!({ "type": "input_text", "text": part["text"] }),
    }
}

fn content(message: &Value) -> Value {
    match message["content"].as_array() {
        Some(parts) => parts.iter().map(part).collect(),
        None => message["content"].clone(),
    }
}

fn input_items(message: &Value) -> Vec<Value> {
    if message["role"] == "tool" {
        return vec![json!({ "type": "function_call_output", "call_id": message["tool_call_id"], "output": content(message) })];
    }
    // What the model wrote goes back exactly as it came, sealed reasoning included.
    if let Some(items) = message["output_items"].as_array() {
        return items.clone();
    }
    vec![json!({ "role": message["role"], "content": content(message) })]
}

/// Tools have to be grouped in a namespace for ChatGPT plan use.
fn namespace(tools: &[McpTool]) -> Value {
    let functions: Vec<Value> = tools
        .iter()
        .map(|tool| json!({ "type": "function", "name": tool.name, "description": tool.description, "parameters": tool.schema, "strict": false }))
        .collect();
    json!([{ "type": "namespace", "name": NAMESPACE, "description": "Read and change the person's notes in Folio Note.", "tools": functions }])
}

/// Without a picked level the model thinks as long as OpenAI set for it.
fn reasoning(thinking: Option<&str>) -> Value {
    match thinking {
        Some(level) => json!({ "summary": "auto", "effort": level }),
        None => json!({ "summary": "auto" }),
    }
}

pub fn request_body(model: &str, thinking: Option<&str>, system_prompt: &str, messages: &[Value], tools: &[McpTool]) -> Value {
    let input: Vec<Value> = messages.iter().flat_map(input_items).collect();
    let mut body = json!({
        "model": model,
        "instructions": system_prompt,
        "input": input,
        "reasoning": reasoning(thinking),
        "store": false,
        "stream": true,
    });
    if !tools.is_empty() {
        body["tools"] = namespace(tools);
    }
    body
}
