use serde_json::{Value, json};
use std::io::{BufRead, Write};

fn tools(pictures: bool) -> Value {
    let mut list = json!({ "tools": [
        { "name": "read_page", "description": "Read a page", "inputSchema": { "type": "object" }, "annotations": { "readOnlyHint": true } },
        { "name": "edit_page", "description": "Edit a page", "inputSchema": { "type": "object" }, "annotations": { "readOnlyHint": false } },
        { "name": "trash_node", "description": "Trash", "inputSchema": { "type": "object" } }
    ] });
    if pictures {
        let tool = json!({ "name": "read_attachment", "description": "Read a file", "inputSchema": { "type": "object" }, "annotations": { "readOnlyHint": true } });
        list["tools"].as_array_mut().unwrap().push(tool);
    }
    list
}

/// `bytes` letters of base64 that start like a PNG, or like nothing for `broken`.
fn picture(arguments: &Value) -> Value {
    let start = if arguments["broken"] == true { "AAAA" } else { "iVBORw0KGgoAAAAA" };
    let size = arguments["bytes"].as_u64().unwrap_or(0) as usize;
    json!([{ "type": "text", "text": "# cat.png" }, { "type": "image", "mimeType": "image/png", "data": format!("{start}{}", "A".repeat(size / 4 * 4)) }])
}

fn log_call(log: &Option<String>, name: &str) {
    if let Some(path) = log {
        let mut file = std::fs::OpenOptions::new().create(true).append(true).open(path).unwrap();
        writeln!(file, "{name}").unwrap();
    }
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let log = args.iter().position(|arg| arg == "--log").and_then(|at| args.get(at + 1).cloned());
    let pictures = args.iter().any(|arg| arg == "--pictures");
    let stdin = std::io::stdin();
    let mut out = std::io::stdout();
    for line in stdin.lock().lines().map_while(Result::ok) {
        let Ok(message) = serde_json::from_str::<Value>(&line) else { continue };
        let Some(id) = message.get("id").cloned() else { continue };
        let result = match message["method"].as_str().unwrap_or("") {
            "initialize" => json!({ "protocolVersion": "2025-06-18", "capabilities": { "tools": {} } }),
            "tools/list" => tools(pictures),
            "tools/call" => {
                let name = message["params"]["name"].as_str().unwrap_or("").to_string();
                log_call(&log, &name);
                let arguments = &message["params"]["arguments"];
                let text = json!([{ "type": "text", "text": format!("{name} ran with {arguments}") }]);
                json!({ "content": if name == "read_attachment" { picture(arguments) } else { text } })
            }
            _ => json!({}),
        };
        writeln!(out, "{}", json!({ "jsonrpc": "2.0", "id": id, "result": result })).unwrap();
        out.flush().unwrap();
    }
}
