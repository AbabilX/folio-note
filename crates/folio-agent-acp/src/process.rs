use std::io::{BufRead, BufReader, Read, Write};
use std::path::PathBuf;
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::{Arc, Mutex, mpsc};

const STDERR_LIMIT: usize = 8 * 1024;

fn hide_console_window(command: &mut Command) {
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        command.creation_flags(CREATE_NO_WINDOW);
    }
    #[cfg(not(target_os = "windows"))]
    let _ = command;
}

#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct LaunchSpec {
    pub program: PathBuf,
    pub args: Vec<String>,
    pub cwd: PathBuf,
    pub env: Vec<(String, String)>,
}

pub struct ChildProcess {
    stdin: Mutex<ChildStdin>,
    child: Mutex<Child>,
    stderr_tail: Arc<Mutex<String>>,
}

impl ChildProcess {
    pub fn spawn(spec: &LaunchSpec) -> Result<(Self, mpsc::Receiver<String>), String> {
        let mut command = Command::new(&spec.program);
        command
            .args(&spec.args)
            .current_dir(&spec.cwd)
            .envs(spec.env.iter().map(|(key, value)| (key.as_str(), value.as_str())))
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped());
        hide_console_window(&mut command);
        let mut child = command.spawn().map_err(|error| format!("Could not start {}: {error}", spec.program.display()))?;
        let stdin = child.stdin.take().ok_or("cannot write to the agent")?;
        let stdout = child.stdout.take().ok_or("cannot read the agent's output")?;
        let stderr = child.stderr.take().ok_or("cannot read the agent's errors")?;
        let stderr_tail = collect_stderr(stderr);
        let (sender, receiver) = mpsc::channel();
        std::thread::spawn(move || {
            for line in BufReader::new(stdout).lines().map_while(Result::ok) {
                if sender.send(line).is_err() {
                    return;
                }
            }
        });
        Ok((Self { stdin: Mutex::new(stdin), child: Mutex::new(child), stderr_tail }, receiver))
    }

    pub fn write_line(&self, line: &str) -> Result<(), String> {
        let mut stdin = self.stdin.lock().map_err(|_| "busy".to_string())?;
        writeln!(stdin, "{line}").and_then(|_| stdin.flush()).map_err(|error| format!("The agent is not listening: {error}"))
    }

    pub fn stderr_tail(&self) -> Arc<Mutex<String>> {
        self.stderr_tail.clone()
    }

    pub fn kill(&self) {
        if let Ok(mut child) = self.child.lock() {
            let _ = child.kill();
            let _ = child.wait();
        }
    }
}

impl Drop for ChildProcess {
    fn drop(&mut self) {
        self.kill();
    }
}

fn collect_stderr(stderr: impl Read + Send + 'static) -> Arc<Mutex<String>> {
    let text = Arc::new(Mutex::new(String::new()));
    let sink = text.clone();
    std::thread::spawn(move || {
        for line in BufReader::new(stderr).lines().map_while(Result::ok) {
            if let Ok(mut text) = sink.lock() {
                text.push_str(&line);
                text.push('\n');
                if text.len() > STDERR_LIMIT {
                    let cut = text.len() - STDERR_LIMIT / 2;
                    let cut = (cut..text.len()).find(|index| text.is_char_boundary(*index)).unwrap_or(text.len());
                    text.drain(..cut);
                }
            }
        }
    });
    text
}
