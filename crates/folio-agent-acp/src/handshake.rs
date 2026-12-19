use crate::rpc::{RpcError, RpcProcess};
use serde_json::{Value, json};
use std::path::Path;
use std::time::Duration;

const INIT_WAIT: Duration = Duration::from_secs(30);
const SESSION_WAIT: Duration = Duration::from_secs(90);

pub fn initialize(rpc: &RpcProcess) -> Result<Value, String> {
    let params = json!({
        "protocolVersion": 1,
        "clientCapabilities": {
            "fs": { "readTextFile": true, "writeTextFile": true },
            "terminal": false,
            "elicitation": { "form": {} },
        },
        "clientInfo": { "name": "folio", "title": "Folio Note", "version": env!("CARGO_PKG_VERSION") },
    });
    let init = rpc.call("initialize", params, Some(INIT_WAIT)).map_err(|error| error.message)?;
    match init["protocolVersion"].as_u64() {
        Some(version) if version > 0 => Ok(init),
        _ => Err("This agent does not speak ACP protocol version 1".into()),
    }
}

pub struct Opened {
    pub session_id: String,
    pub result: Value,
    pub resumed: bool,
}

pub fn open_session(rpc: &RpcProcess, init: &Value, cwd: &Path, mcp: &Value, resume: Option<&str>) -> Result<Opened, RpcError> {
    let base = json!({ "cwd": cwd, "mcpServers": mcp });
    if let Some(session_id) = resume {
        for method in resume_methods(init) {
            let mut params = base.clone();
            params["sessionId"] = json!(session_id);
            match rpc.call(method, params, Some(SESSION_WAIT)) {
                Ok(result) => return Ok(Opened { session_id: session_id.to_string(), result, resumed: true }),
                Err(error) if crate::auth::is_auth_error(error.code, &error.message) => return Err(error),
                Err(_) => continue,
            }
        }
    }
    let result = rpc.call("session/new", base, Some(SESSION_WAIT))?;
    let session_id = result["sessionId"].as_str().ok_or_else(|| RpcError::plain("The agent gave no session id"))?.to_string();
    Ok(Opened { session_id, result, resumed: false })
}

fn resume_methods(init: &Value) -> Vec<&'static str> {
    let caps = &init["agentCapabilities"];
    let mut methods = Vec::new();
    if caps.pointer("/sessionCapabilities/resume").is_some_and(|value| !value.is_null()) {
        methods.push("session/resume");
    }
    if caps["loadSession"].as_bool() == Some(true) {
        methods.push("session/load");
    }
    methods
}
