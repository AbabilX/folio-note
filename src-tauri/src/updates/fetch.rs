use super::fetch_failure::{FetchFailure, classify};
use std::path::Path;
use std::process::{Command, Stdio};
use std::thread::sleep;
use std::time::Duration;

const MANIFEST_MAX_BYTES: &str = "1000000";

fn curl() -> Command {
    let mut command = Command::new("curl");
    command.args(["--silent", "--show-error", "--fail", "--location", "--proto", "=https", "--proto-redir", "=https"]);
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        command.creation_flags(CREATE_NO_WINDOW);
    }
    command
}

pub fn fetch_text(url: &str) -> Result<Option<String>, String> {
    let output = curl()
        .args(["--connect-timeout", "10", "--max-time", "20", "--max-filesize", MANIFEST_MAX_BYTES, url])
        .output()
        .map_err(|_| "could not start curl".to_string())?;
    if !output.status.success() {
        return match classify(output.status.code(), &String::from_utf8_lossy(&output.stderr)) {
            FetchFailure::NotPublished => Ok(None),
            FetchFailure::Offline => Err("could not reach the update server".to_string()),
            FetchFailure::Other => Err("the update server answered with an error".to_string()),
        };
    }
    String::from_utf8(output.stdout).map(Some).map_err(|_| "the update server sent unreadable data".to_string())
}

pub fn download_file(url: &str, destination: &Path, on_progress: impl Fn(u64)) -> Result<(), String> {
    let mut child = curl()
        .args(["--connect-timeout", "15", "--max-time", "1800", "--output"])
        .arg(destination)
        .arg(url)
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
        .map_err(|_| "could not start curl".to_string())?;
    loop {
        if let Some(status) = child.try_wait().map_err(|error| error.to_string())? {
            return if status.success() { Ok(()) } else { Err("the download failed".to_string()) };
        }
        on_progress(std::fs::metadata(destination).map(|meta| meta.len()).unwrap_or(0));
        sleep(Duration::from_millis(250));
    }
}
