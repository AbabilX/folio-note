//! Work on content that could be damaged or made to overload the reader runs in
//! a second copy of this program. A crash or an endless loop ends only that copy.
use std::io::{Read, Write};
use std::process::{Command, Stdio};
use std::sync::mpsc::channel;
use std::time::Duration;

#[derive(Debug, PartialEq, Eq)]
pub enum WorkerProblem {
    NotStarted,
    TookTooLong,
}

/// Starts this program with `args`, gives it `input` and returns what it wrote,
/// at most `output_limit` bytes.
pub fn run(args: &[String], input: Vec<u8>, time: Duration, output_limit: u64) -> Result<Vec<u8>, WorkerProblem> {
    let exe = std::env::current_exe().map_err(|_| WorkerProblem::NotStarted)?;
    let mut child = Command::new(exe)
        .args(args)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .map_err(|_| WorkerProblem::NotStarted)?;
    let (mut stdin, stdout) = (child.stdin.take(), child.stdout.take());
    std::thread::spawn(move || {
        if let Some(pipe) = stdin.as_mut() {
            let _ = pipe.write_all(&input);
        }
    });
    let (sender, receiver) = channel();
    std::thread::spawn(move || {
        let mut output = Vec::new();
        if let Some(pipe) = stdout {
            let _ = pipe.take(output_limit).read_to_end(&mut output);
        }
        let _ = sender.send(output);
    });
    let Ok(output) = receiver.recv_timeout(time) else {
        let _ = child.kill();
        let _ = child.wait();
        return Err(WorkerProblem::TookTooLong);
    };
    let _ = child.wait();
    Ok(output)
}

/// Everything this process was given, or None when it is more than `limit`.
pub fn read_input(limit: usize) -> Option<Vec<u8>> {
    let mut bytes = Vec::new();
    std::io::stdin().lock().take(limit as u64 + 1).read_to_end(&mut bytes).ok()?;
    (bytes.len() <= limit).then_some(bytes)
}
