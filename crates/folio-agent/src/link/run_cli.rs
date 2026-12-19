use crate::process_util::hide_console_window;
use std::io::Read;
use std::path::Path;
use std::process::{Child, Command, Stdio};
use std::thread::JoinHandle;
use std::time::{Duration, Instant};

fn read_in_background(pipe: Option<impl Read + Send + 'static>) -> JoinHandle<String> {
    std::thread::spawn(move || {
        let mut text = String::new();
        if let Some(mut pipe) = pipe {
            let _ = pipe.read_to_string(&mut text);
        }
        text
    })
}

fn wait_with_deadline(child: &mut Child, timeout: Duration) -> Result<bool, String> {
    let deadline = Instant::now() + timeout;
    loop {
        if let Some(status) = child.try_wait().map_err(|error| error.to_string())? {
            return Ok(status.success());
        }
        if Instant::now() >= deadline {
            let _ = child.kill();
            let _ = child.wait();
            return Err(format!("did not finish within {} seconds", timeout.as_secs().max(1)));
        }
        std::thread::sleep(Duration::from_millis(40));
    }
}

pub fn run_cli(program: &Path, args: &[String], env: &[(String, String)], timeout: Duration) -> Result<String, String> {
    let name = program.file_name().map(|name| name.to_string_lossy().into_owned()).unwrap_or_default();
    let mut command = Command::new(program);
    command
        .args(args)
        .envs(env.iter().map(|(key, value)| (key, value)))
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    hide_console_window(&mut command);
    let mut child = command.spawn().map_err(|error| format!("could not start {name}: {error}"))?;
    let stdout = read_in_background(child.stdout.take());
    let stderr = read_in_background(child.stderr.take());
    let finished = wait_with_deadline(&mut child, timeout).map_err(|error| format!("{name} {error}"))?;
    let output = format!("{}{}", stdout.join().unwrap_or_default(), stderr.join().unwrap_or_default()).trim().to_string();
    match finished {
        true => Ok(output),
        false if output.is_empty() => Err(format!("{name} failed")),
        false => Err(format!("{name} failed: {output}")),
    }
}
