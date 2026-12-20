use super::pdf_text::{PdfPart, extract, plural};
use super::read_attachment::Reply;
use std::io::{Read, Write};
use std::process::{Command, ExitCode, Stdio};
use std::sync::mpsc::channel;
use std::time::Duration;

pub const MAX_PDF_BYTES: usize = 50 * 1024 * 1024;
const WORKER_TIME: Duration = Duration::from_secs(30);
const WORKER_OUTPUT_BYTES: u64 = 4 * 1024 * 1024;
const WORKER_FLAG: &str = "--pdf-worker";

pub fn worker_requested(args: &[String]) -> bool {
    args.first().is_some_and(|flag| flag == WORKER_FLAG)
}

pub fn worker_main(args: &[String]) -> ExitCode {
    let number = |index: usize| args.get(index).and_then(|text| text.parse::<usize>().ok());
    let (Some(start), Some(end), Some(cap)) = (number(1), number(2), number(3)) else {
        return ExitCode::FAILURE;
    };
    let mut bytes = Vec::new();
    let read = std::io::stdin().lock().take(MAX_PDF_BYTES as u64 + 1).read_to_end(&mut bytes);
    if read.is_err() || bytes.len() > MAX_PDF_BYTES {
        return ExitCode::FAILURE;
    }
    let outcome = extract(&bytes, start as u32, end as u32, cap);
    let written = serde_json::to_writer(std::io::stdout().lock(), &outcome);
    if written.is_ok() { ExitCode::SUCCESS } else { ExitCode::FAILURE }
}

fn run_worker(bytes: Vec<u8>, start: u32, end: u32, cap: usize) -> Result<PdfPart, String> {
    let exe = std::env::current_exe().map_err(|_| "the PDF reader could not start".to_string())?;
    let mut child = Command::new(exe)
        .args([WORKER_FLAG, &start.to_string(), &end.to_string(), &cap.to_string()])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()
        .map_err(|_| "the PDF reader could not start".to_string())?;
    let (mut stdin, stdout) = (child.stdin.take(), child.stdout.take());
    std::thread::spawn(move || {
        if let Some(pipe) = stdin.as_mut() {
            let _ = pipe.write_all(&bytes);
        }
    });
    let (sender, receiver) = channel();
    std::thread::spawn(move || {
        let mut output = Vec::new();
        if let Some(pipe) = stdout {
            let _ = pipe.take(WORKER_OUTPUT_BYTES).read_to_end(&mut output);
        }
        let _ = sender.send(output);
    });
    let Ok(output) = receiver.recv_timeout(WORKER_TIME) else {
        let _ = child.kill();
        let _ = child.wait();
        return Err("reading this PDF took too long and was stopped".to_string());
    };
    let _ = child.wait();
    serde_json::from_slice::<Result<PdfPart, String>>(&output)
        .map_err(|_| "this PDF could not be read (the reader stopped unexpectedly; the file may be damaged)".to_string())?
}

fn describe(name: &str, size: usize, part: &PdfPart) -> String {
    let last = part.pages.last().map_or(part.first_page, |(number, _)| *number);
    let mut out = format!("# {name}\npdf · {size} bytes · {} total · showing pages {}-{last}\n", plural(part.total_pages), part.first_page);
    for (number, text) in &part.pages {
        out.push_str(&format!("\n--- page {number} ---\n{text}\n"));
    }
    if let Some(cut) = part.cut_page {
        out.push_str(&format!("\n[Page {cut} was longer than the limit and was cut.]\n"));
    }
    if let Some(next) = part.next_page {
        out.push_str(&format!("\n[More follows. Call read_attachment again with the same arguments and start_page={next} to read the next part.]\n"));
    }
    out
}

pub fn read(name: &str, bytes: Vec<u8>, start: u32, end: u32, cap: usize) -> Result<Reply, String> {
    let size = bytes.len();
    let part = run_worker(bytes, start, end, cap)?;
    if part.pages.iter().all(|(_, text)| text.is_empty()) && part.next_page.is_none() {
        return Ok(Reply::text(format!(
            "# {name}\npdf · {size} bytes · {}\nThis PDF has no text layer (it looks scanned), so its text cannot be read here. Ask the user to attach it in the agent panel instead, where the agent can look at it directly.",
            plural(part.total_pages)
        )));
    }
    Ok(Reply::text(describe(name, size, &part)))
}
