//! Spreadsheets are read in a worker: a small file can unpack to a huge one.
use super::sheet_text;
use super::worker::{self, WorkerProblem};
use std::process::ExitCode;
use std::time::Duration;

pub const MAX_SHEET_BYTES: usize = 20 * 1024 * 1024;
const WORKER_FLAG: &str = "--sheet-worker";
const WORKER_TIME: Duration = Duration::from_secs(30);
const WORKER_OUTPUT_BYTES: u64 = 64 * 1024 * 1024;

pub fn worker_requested(args: &[String]) -> bool {
    args.first().is_some_and(|flag| flag == WORKER_FLAG)
}

pub fn worker_main() -> ExitCode {
    let Some(bytes) = worker::read_input(MAX_SHEET_BYTES) else { return ExitCode::FAILURE };
    let written = serde_json::to_writer(std::io::stdout().lock(), &sheet_text::read(&bytes));
    if written.is_ok() { ExitCode::SUCCESS } else { ExitCode::FAILURE }
}

pub fn to_text(bytes: Vec<u8>) -> Result<String, String> {
    let output = worker::run(&[WORKER_FLAG.to_string()], bytes, WORKER_TIME, WORKER_OUTPUT_BYTES).map_err(|problem| match problem {
        WorkerProblem::NotStarted => "the spreadsheet reader could not start".to_string(),
        WorkerProblem::TookTooLong => "reading this spreadsheet took too long and was stopped".to_string(),
    })?;
    serde_json::from_slice::<Result<String, String>>(&output).map_err(|_| "this spreadsheet could not be read (it may be damaged or far too large)".to_string())?
}
