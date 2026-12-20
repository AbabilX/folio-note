mod data_dir;
mod handshake;
mod protocol;
mod server;
mod tools;

use server::Server;
use std::process::ExitCode;

fn main() -> ExitCode {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if tools::pdf_worker_requested(&args) {
        return tools::pdf_worker_main(&args);
    }
    match start(&args) {
        Ok(()) => ExitCode::SUCCESS,
        Err(message) => {
            eprintln!("folio-mcp: {message}");
            ExitCode::FAILURE
        }
    }
}

fn start(args: &[String]) -> Result<(), String> {
    let dir = data_dir::resolve(args)?;
    let server = Server::open(&dir)?;
    eprintln!("folio-mcp: using notes in {}", dir.display());
    let mut input = std::io::stdin().lock();
    let mut output = std::io::stdout().lock();
    server.run(&mut input, &mut output)
}
