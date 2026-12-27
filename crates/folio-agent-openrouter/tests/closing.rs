#![cfg(unix)]

use folio_agent_openrouter::McpTools;
use folio_agent_protocol::McpServer;
use std::time::{Duration, Instant};

fn open_files() -> usize {
    std::fs::read_dir("/dev/fd").unwrap().count()
}

#[test]
fn closed_threads_leave_no_pipe_and_no_helper_behind() {
    let server = McpServer { name: "folio".into(), command: env!("CARGO_BIN_EXE_folio-fake-mcp").into(), args: Vec::new() };
    let before = open_files();
    for _ in 0..20 {
        let tools = McpTools::start(&server, &std::env::temp_dir()).unwrap();
        tools.stop();
    }
    let until = Instant::now() + Duration::from_secs(5);
    while open_files() > before && Instant::now() < until {
        std::thread::sleep(Duration::from_millis(50));
    }
    assert_eq!(open_files(), before);
}
