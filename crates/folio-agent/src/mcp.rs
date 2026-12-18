use folio_agent_protocol::McpServer;
use std::path::Path;

pub fn folio_mcp_server(mcp_path: &Path, data_dir: &Path) -> McpServer {
    McpServer {
        name: "folio".into(),
        command: mcp_path.to_path_buf(),
        args: vec!["--data-dir".into(), data_dir.to_string_lossy().into_owned()],
    }
}
