use serde_json::{Value, json};
use std::io::{BufRead, Write};

struct Fake {
    signed_in: bool,
    model: String,
    mode: String,
    prompt_id: Option<Value>,
    waiting_for: Option<&'static str>,
    mcp: String,
}

fn send(value: Value) {
    let mut out = std::io::stdout().lock();
    let _ = writeln!(out, "{value}");
    let _ = out.flush();
}

fn update(update: Value) {
    send(json!({ "jsonrpc": "2.0", "method": "session/update", "params": { "sessionId": "fake-1", "update": update } }));
}

fn chunk(text: &str) {
    update(json!({ "sessionUpdate": "agent_message_chunk", "content": { "type": "text", "text": text } }));
}

fn reply(id: &Value, result: Value) {
    send(json!({ "jsonrpc": "2.0", "id": id, "result": result }));
}

fn options(model: &str, mode: &str) -> Value {
    json!([
        { "id": "model", "name": "Model", "category": "model", "type": "select", "currentValue": model,
          "options": [{ "value": "fast", "name": "Fast" }, { "value": "smart", "name": "Smart" }] },
        { "id": "mode", "name": "Mode", "category": "mode", "type": "select", "currentValue": mode,
          "options": [{ "group": "g", "name": "Modes", "options": [
            { "value": "default", "name": "Default" }, { "value": "accept-edits", "name": "Accept edits" },
            { "value": "auto", "name": "Auto" }, { "value": "plan", "name": "Plan" }] }] },
    ])
}

fn ask_permission(title: &str, tool_name: &str, kind: &str) {
    let meta = json!({ "gemini-cli": { "mcp": { "server_name": "folio", "tool_name": tool_name } } });
    let call = json!({ "toolCallId": format!("call-{tool_name}"), "title": title, "kind": kind, "status": "pending", "_meta": meta });
    update(json!({ "sessionUpdate": "tool_call", "toolCallId": format!("call-{tool_name}"), "title": title, "kind": kind, "status": "pending" }));
    let options = json!([{ "optionId": "yes", "name": "Allow", "kind": "allow_once" }, { "optionId": "no", "name": "Reject", "kind": "reject_once" }]);
    send(json!({ "jsonrpc": "2.0", "id": 900, "method": "session/request_permission", "params": { "sessionId": "fake-1", "toolCall": call, "options": options } }));
}

fn hello(prompt: &Value) {
    let first = prompt[0]["text"].as_str().unwrap_or("");
    chunk(if first.contains("<folio-instructions>") { "system:yes " } else { "system:no " });
    update(json!({ "sessionUpdate": "agent_thought_chunk", "content": { "type": "text", "text": "thinking" } }));
    chunk("Hi ");
    chunk("there");
    update(json!({ "sessionUpdate": "tool_call", "toolCallId": "t1", "title": "read_page (folio MCP Server)", "kind": "read", "status": "in_progress", "rawInput": { "id": 1 } }));
    update(json!({ "sessionUpdate": "tool_call_update", "toolCallId": "t1", "status": "completed", "content": [{ "type": "content", "content": { "type": "text", "text": "page body" } }] }));
    update(json!({ "sessionUpdate": "plan", "entries": [{ "content": "read", "status": "completed", "priority": "high" }] }));
    chunk("Done");
}

impl Fake {
    fn request(&mut self, id: Value, method: &str, params: &Value) {
        match method {
            "initialize" => reply(&id, json!({ "protocolVersion": 1, "authMethods": [{ "id": "key", "name": "API key" }], "agentCapabilities": { "loadSession": true, "promptCapabilities": { "image": true } } })),
            "authenticate" => {
                if std::env::var("FAKE_ACP_FAIL_AUTH").is_ok() {
                    send(json!({ "jsonrpc": "2.0", "id": id, "error": { "code": -32000, "message": "This client is no longer supported for Gemini Code Assist for individuals." } }));
                    return;
                }
                self.signed_in = true;
                reply(&id, json!({}));
            }
            "session/new" | "session/load" if !self.signed_in && std::env::var("FAKE_ACP_NEEDS_AUTH").is_ok() => {
                send(json!({ "jsonrpc": "2.0", "id": id, "error": { "code": -32000, "message": "Authentication required" } }));
            }
            "session/new" => {
                let names: Vec<String> = params["mcpServers"].as_array().into_iter().flatten().filter_map(|s| s["name"].as_str().map(String::from)).collect();
                self.mcp = names.join(",");
                reply(&id, json!({ "sessionId": "fake-1", "configOptions": options(&self.model, &self.mode) }));
                update(json!({ "sessionUpdate": "available_commands_update", "availableCommands": [{ "name": "/compact", "description": "Compact" }] }));
            }
            "session/load" => reply(&id, json!({ "configOptions": options(&self.model, &self.mode) })),
            "session/set_config_option" => {
                if params["configId"] == "model" {
                    self.model = params["value"].as_str().unwrap_or("fast").to_string();
                }
                if params["configId"] == "mode" {
                    self.mode = params["value"].as_str().unwrap_or("default").to_string();
                }
                reply(&id, json!({ "configOptions": options(&self.model, &self.mode) }));
            }
            "session/prompt" => self.prompt(id, &params["prompt"]),
            _ => send(json!({ "jsonrpc": "2.0", "id": id, "error": { "code": -32601, "message": "no" } })),
        }
    }

    fn prompt(&mut self, id: Value, prompt: &Value) {
        let text = prompt.as_array().and_then(|blocks| blocks.last()).and_then(|block| block["text"].as_str()).unwrap_or("");
        self.prompt_id = Some(id.clone());
        match text {
            "write" => {
                ask_permission("edit_page", "edit_page", "edit");
                self.waiting_for = Some("permission");
            }
            "trash" => {
                ask_permission("trash_node", "trash_node", "delete");
                self.waiting_for = Some("permission");
            }
            "mcp_read" => {
                let call = json!({
                    "toolCallId": "call-mcp-read",
                    "title": "MCP Tool list_spaces",
                    "kind": "execute",
                    "status": "pending",
                    "rawInput": { "ServerName": "folio", "ToolName": "list_spaces", "Arguments": {} }
                });
                let options = json!([{ "optionId": "yes", "name": "Allow", "kind": "allow_once" }, { "optionId": "no", "name": "Reject", "kind": "reject_once" }]);
                send(json!({ "jsonrpc": "2.0", "id": 901, "method": "session/request_permission", "params": { "sessionId": "fake-1", "toolCall": call, "options": options } }));
                self.waiting_for = Some("permission");
            }
            "mcp_write" => {
                let call = json!({
                    "toolCallId": "call-mcp-write",
                    "title": "MCP Tool create_page",
                    "kind": "execute",
                    "status": "pending",
                    "rawInput": { "ServerName": "folio", "ToolName": "create_page", "Arguments": { "space_id": 1, "title": "X" } }
                });
                let options = json!([{ "optionId": "yes", "name": "Allow", "kind": "allow_once" }, { "optionId": "no", "name": "Reject", "kind": "reject_once" }]);
                send(json!({ "jsonrpc": "2.0", "id": 902, "method": "session/request_permission", "params": { "sessionId": "fake-1", "toolCall": call, "options": options } }));
                self.waiting_for = Some("permission");
            }
            "shell" => {
                ask_permission("Run ls", "shell", "execute");
                self.waiting_for = Some("permission");
            }
            "ask" => {
                update(json!({
                    "sessionUpdate": "tool_call",
                    "toolCallId": "call-ask-1",
                    "name": "ask_question",
                    "title": "Run ask_question",
                    "kind": "other",
                    "status": "in_progress"
                }));
                send(json!({
                    "jsonrpc": "2.0",
                    "id": "elicit-1",
                    "method": "elicitation/create",
                    "params": {
                        "sessionId": "fake-1",
                        "toolCallId": "call-ask-1",
                        "mode": "form",
                        "message": "The agent has 2 questions.",
                        "requestedSchema": {
                            "type": "object",
                            "properties": {
                                "q1": {
                                    "type": "string",
                                    "title": "Pick mode",
                                    "oneOf": [
                                        { "const": "1", "title": "Safe" },
                                        { "const": "2", "title": "Fast" }
                                    ]
                                },
                                "q1_other": { "type": "string", "title": "Other" },
                                "q2": {
                                    "type": "array",
                                    "title": "Targets",
                                    "items": {
                                        "anyOf": [
                                            { "const": "1", "title": "Web" },
                                            { "const": "2", "title": "Desktop" }
                                        ]
                                    }
                                },
                                "q2_other": { "type": "string", "title": "Other" }
                            }
                        }
                    }
                }));
                self.waiting_for = Some("elicitation");
            }
            "wait" => self.waiting_for = Some("cancel"),
            "leave_plan" => {
                self.mode = "default".into();
                update(json!({ "sessionUpdate": "current_mode_update", "currentModeId": "default" }));
                self.end("end_turn");
            }
            "blocks" => {
                let kinds: Vec<&str> = prompt.as_array().into_iter().flatten().filter_map(|block| block["type"].as_str()).collect();
                chunk(&format!("blocks:{}", kinds.join(",")));
                self.end("end_turn");
            }
            _ => {
                chunk(&format!("mcp:{} ", self.mcp));
                hello(prompt);
                self.end("end_turn");
            }
        }
    }

    fn end(&mut self, reason: &str) {
        if let Some(id) = self.prompt_id.take() {
            reply(&id, json!({ "stopReason": reason, "usage": { "inputTokens": 5, "outputTokens": 7 } }));
        }
        self.waiting_for = None;
    }

    fn answer(&mut self, message: &Value) {
        if self.waiting_for == Some("elicitation") {
            let result = &message["result"];
            update(json!({
                "sessionUpdate": "tool_call_update",
                "toolCallId": "call-ask-1",
                "status": "completed"
            }));
            chunk(&format!("elicitation:{}", result));
            self.end("end_turn");
            return;
        }
        if self.waiting_for != Some("permission") {
            return;
        }
        let outcome = &message["result"]["outcome"];
        let picked = outcome["optionId"].as_str().unwrap_or(outcome["outcome"].as_str().unwrap_or("?")).to_string();
        chunk(&format!("permission:{picked}"));
        self.end("end_turn");
    }
}

fn main() {
    let mut fake = Fake { signed_in: false, model: "fast".into(), mode: "default".into(), prompt_id: None, waiting_for: None, mcp: String::new() };
    for line in std::io::stdin().lock().lines().map_while(Result::ok) {
        let Ok(message) = serde_json::from_str::<Value>(&line) else { continue };
        match (message["method"].as_str(), message.get("id").cloned()) {
            (Some(method), Some(id)) => fake.request(id, method, &message["params"]),
            (Some("session/cancel"), None) if fake.waiting_for == Some("cancel") => fake.end("cancelled"),
            (Some(_), None) => {}
            (None, Some(_)) => fake.answer(&message),
            (None, None) => {}
        }
    }
}
