use crate::tool_pictures::{ToolOutput, read_output};
use crate::tools::McpTool;
use folio_agent_acp::{Incoming, LaunchSpec, RpcProcess};
use folio_agent_protocol::McpServer;
use serde_json::{Value, json};
use std::path::Path;
use std::sync::Arc;
use std::time::Duration;

const START_WAIT: Duration = Duration::from_secs(30);
const CALL_WAIT: Duration = Duration::from_secs(120);

pub struct McpTools {
    rpc: Arc<RpcProcess>,
    tools: Vec<McpTool>,
}

pub fn mcp_launch(server: &McpServer, cwd: &Path) -> LaunchSpec {
    LaunchSpec { program: server.command.clone(), args: server.args.clone(), cwd: cwd.to_path_buf(), env: Vec::new() }
}

fn tool_of(entry: &Value) -> Option<McpTool> {
    Some(McpTool {
        name: entry["name"].as_str()?.to_string(),
        description: entry["description"].as_str().unwrap_or("").to_string(),
        schema: entry.get("inputSchema").cloned().unwrap_or_else(|| json!({ "type": "object" })),
        read_only: entry["annotations"]["readOnlyHint"].as_bool().unwrap_or(false),
    })
}

impl McpTools {
    pub fn start(server: &McpServer, cwd: &Path) -> Result<Self, String> {
        let (rpc, incoming) = RpcProcess::spawn(&mcp_launch(server, cwd)).map_err(|_| "Folio Note could not start its notes tools".to_string())?;
        let answerer = rpc.clone();
        std::thread::spawn(move || {
            for message in incoming {
                match message {
                    Incoming::Request { id, .. } => drop(answerer.respond_error(&id, "Folio Note does not support this request")),
                    // Without this the thread keeps itself alive after the notes tools have stopped.
                    Incoming::Closed(_) => return,
                    _ => {}
                }
            }
        });
        let hello = json!({ "protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": { "name": "folio-note", "version": env!("CARGO_PKG_VERSION") } });
        let started = rpc.call("initialize", hello, Some(START_WAIT)).and_then(|_| {
            rpc.notify("notifications/initialized", json!({})).map_err(folio_agent_acp::RpcError::plain)?;
            rpc.call("tools/list", json!({}), Some(START_WAIT))
        });
        let listed = match started {
            Ok(listed) => listed,
            Err(error) => {
                rpc.stop();
                return Err(format!("Folio Note's notes tools did not start: {}", error.message));
            }
        };
        let tools = listed["tools"].as_array().into_iter().flatten().filter_map(tool_of).collect();
        Ok(Self { rpc, tools })
    }

    pub fn tools(&self) -> &[McpTool] {
        &self.tools
    }

    pub fn find(&self, name: &str) -> Option<&McpTool> {
        self.tools.iter().find(|tool| tool.name == name)
    }

    pub fn call(&self, name: &str, arguments: Value, takes_pictures: bool) -> Result<ToolOutput, String> {
        let result = self.rpc.call("tools/call", json!({ "name": name, "arguments": arguments }), Some(CALL_WAIT)).map_err(|error| error.message)?;
        let output = read_output(&result, takes_pictures);
        if result["isError"].as_bool().unwrap_or(false) { Err(output.text) } else { Ok(output) }
    }

    pub fn stop(&self) {
        self.rpc.stop();
    }
}
