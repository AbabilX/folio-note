use std::io::Read;
use std::process::{Child, Command, Stdio};
use std::thread::JoinHandle;
use std::time::{Duration, Instant};

const POLL_INTERVAL: Duration = Duration::from_millis(40);
const READ_CHUNK: usize = 4096;

/// Prevents Windows GUI apps from opening a visible blank console window when spawning CLI tools.
pub fn hide_console_window(command: &mut Command) {
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        command.creation_flags(CREATE_NO_WINDOW);
    }
    #[cfg(not(target_os = "windows"))]
    let _ = command;
}

pub struct CommandOutput {
    pub code: Option<i32>,
    pub success: bool,
    pub stdout: String,
    pub stderr: String,
}

fn read_tail(pipe: Option<impl Read + Send + 'static>, max_bytes: usize) -> JoinHandle<String> {
    std::thread::spawn(move || {
        let Some(mut pipe) = pipe else { return String::new() };
        let mut buf = Vec::new();
        let mut chunk = [0u8; READ_CHUNK];
        let keep_cap = max_bytes.saturating_mul(2).max(READ_CHUNK);
        while let Ok(read) = pipe.read(&mut chunk) {
            if read == 0 {
                break;
            }
            buf.extend_from_slice(&chunk[..read]);
            if buf.len() > keep_cap {
                let drop_len = buf.len() - max_bytes;
                buf.drain(..drop_len);
            }
        }
        if buf.len() > max_bytes {
            let drop_len = buf.len() - max_bytes;
            buf.drain(..drop_len);
        }
        String::from_utf8_lossy(&buf).into_owned()
    })
}

fn wait_with_timeout(child: &mut Child, timeout: Duration) -> Result<Option<i32>, String> {
    let deadline = Instant::now() + timeout;
    loop {
        if let Some(status) = child.try_wait().map_err(|error| error.to_string())? {
            return Ok(status.code());
        }
        if Instant::now() >= deadline {
            let _ = child.kill();
            let _ = child.wait();
            return Err(format!("timed out after {} seconds", timeout.as_secs().max(1)));
        }
        std::thread::sleep(POLL_INTERVAL);
    }
}

pub fn run_command_with_timeout(command: &mut Command, timeout: Duration, max_bytes: usize) -> Result<CommandOutput, String> {
    command.stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::piped());
    hide_console_window(command);
    let mut child = command.spawn().map_err(|error| error.to_string())?;
    let stdout = read_tail(child.stdout.take(), max_bytes);
    let stderr = read_tail(child.stderr.take(), max_bytes);
    let code = wait_with_timeout(&mut child, timeout)?;
    let stdout = stdout.join().unwrap_or_default();
    let stderr = stderr.join().unwrap_or_default();
    Ok(CommandOutput { code, success: code == Some(0), stdout, stderr })
}

/// Removes terminal ANSI escape sequences so CLI errors stay readable in UI alerts.
pub fn strip_ansi(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut chars = text.chars().peekable();
    while let Some(ch) = chars.next() {
        if ch == '\x1b' {
            if matches!(chars.peek(), Some('[')) {
                chars.next();
                for next in chars.by_ref() {
                    if ('@'..='~').contains(&next) {
                        break;
                    }
                }
            }
            continue;
        }
        out.push(ch);
    }
    out
}

pub fn clean_last_line(text: &str, max_chars: usize) -> String {
    let stripped = strip_ansi(text);
    let line = stripped.lines().map(str::trim).filter(|line| !line.is_empty()).next_back().unwrap_or("");
    line.chars().take(max_chars).collect()
}
