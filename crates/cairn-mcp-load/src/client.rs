use serde_json::{Value, json};
use std::io::{BufRead, BufReader, Write};
use std::path::Path;
use std::process::{Child, ChildStdin, ChildStdout, Command, Stdio};

pub struct McpClient {
    child: Child,
    input: ChildStdin,
    output: BufReader<ChildStdout>,
    next_id: u64,
}

pub struct ToolReply {
    pub text: String,
    pub is_error: bool,
}

impl McpClient {
    pub fn start(binary: &Path, data_dir: &Path, log_name: &str) -> Result<Self, String> {
        let log = std::fs::File::create(data_dir.join(log_name)).map_err(|e| e.to_string())?;
        let mut child = Command::new(binary)
            .arg("--data-dir")
            .arg(data_dir)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(log)
            .spawn()
            .map_err(|e| format!("could not start cairn-mcp: {e}"))?;
        let input = child.stdin.take().ok_or("no stdin")?;
        let output = BufReader::new(child.stdout.take().ok_or("no stdout")?);
        let mut client = Self { child, input, output, next_id: 1 };
        client.request("initialize", json!({
            "protocolVersion": "2025-06-18",
            "capabilities": {},
            "clientInfo": { "name": "cairn-load", "version": "1" }
        }))?;
        client.send(&json!({ "jsonrpc": "2.0", "method": "notifications/initialized" }))?;
        Ok(client)
    }

    pub fn call(&mut self, tool: &str, arguments: Value) -> Result<ToolReply, String> {
        let result = self.request("tools/call", json!({ "name": tool, "arguments": arguments }))?;
        let text = result["content"][0]["text"].as_str().unwrap_or("").to_string();
        let is_error = result["isError"].as_bool().unwrap_or(false);
        Ok(ToolReply { text, is_error })
    }

    pub fn request(&mut self, method: &str, params: Value) -> Result<Value, String> {
        let id = self.next_id;
        self.next_id += 1;
        self.send(&json!({ "jsonrpc": "2.0", "id": id, "method": method, "params": params }))?;
        let mut line = String::new();
        self.output.read_line(&mut line).map_err(|e| e.to_string())?;
        if line.is_empty() {
            let status = self.child.try_wait().ok().flatten();
            return Err(format!("server closed its output (exit: {status:?})"));
        }
        let reply: Value = serde_json::from_str(&line).map_err(|e| format!("bad reply {line:?}: {e}"))?;
        if reply["id"] != json!(id) {
            return Err(format!("reply id mismatch: {line}"));
        }
        if let Some(error) = reply.get("error") {
            return Err(format!("rpc error: {error}"));
        }
        Ok(reply["result"].clone())
    }

    fn send(&mut self, message: &Value) -> Result<(), String> {
        writeln!(self.input, "{message}").map_err(|e| e.to_string())?;
        self.input.flush().map_err(|e| e.to_string())
    }
}

impl Drop for McpClient {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}
