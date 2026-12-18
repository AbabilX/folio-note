use super::detect::child_path_env;
use super::events::AgentEvent;
use super::prepare::{PreparedRun, clean_up};
use std::collections::HashMap;
use std::io::{BufRead, BufReader, Read};
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

const TIME_LIMIT: Duration = Duration::from_secs(600);
const STDERR_LIMIT: usize = 8 * 1024;

pub struct RunHandle {
    child: Mutex<Child>,
    stopped: AtomicBool,
    timed_out: AtomicBool,
    heard: AtomicBool,
    stalled: AtomicBool,
}

pub type RunMap = Arc<Mutex<HashMap<String, Arc<RunHandle>>>>;

#[derive(Default)]
pub struct Runs(pub RunMap);

pub fn start(runs: &RunMap, thread_id: &str, run: PreparedRun, send: impl Fn(AgentEvent) + Send + 'static) -> Result<(), String> {
    let mut map = runs.lock().map_err(|_| "busy, try again".to_string())?;
    if map.contains_key(thread_id) {
        clean_up(&run.cleanup);
        return Err("This thread is already working. Stop it first.".into());
    }
    let mut child = spawn(&run).inspect_err(|_| clean_up(&run.cleanup))?;
    let stdout = child.stdout.take().ok_or("cannot read the agent's output")?;
    let stderr = child.stderr.take().ok_or("cannot read the agent's errors")?;
    let handle = Arc::new(RunHandle {
        child: Mutex::new(child),
        stopped: false.into(),
        timed_out: false.into(),
        heard: false.into(),
        stalled: false.into(),
    });
    map.insert(thread_id.to_string(), handle.clone());
    drop(map);
    let stderr_text = collect_stderr(stderr);
    watch_time(runs.clone(), thread_id.to_string(), handle.clone(), run.stall_after);
    let runs = runs.clone();
    let thread_id = thread_id.to_string();
    std::thread::spawn(move || {
        let started = Instant::now();
        let summary = pump(stdout, run.parse, &handle, &send);
        finish(&handle, summary, started, &stderr_text, run.stall_message, &send);
        if let Ok(mut map) = runs.lock() {
            map.remove(&thread_id);
        }
        clean_up(&run.cleanup);
    });
    Ok(())
}

pub fn stop(runs: &RunMap, thread_id: &str) {
    let handle = runs.lock().ok().and_then(|map| map.get(thread_id).cloned());
    if let Some(handle) = handle {
        handle.stopped.store(true, Ordering::SeqCst);
        kill(&handle);
    }
}

fn spawn(run: &PreparedRun) -> Result<Child, String> {
    Command::new(&run.program)
        .args(&run.args)
        .current_dir(&run.work_dir)
        .env("PATH", child_path_env())
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|error| format!("Could not start {}: {error}", run.program.display()))
}

struct Summary {
    steps: u32,
    session_id: String,
    saw_error: bool,
}

fn pump(stdout: impl Read, parse: fn(&str) -> Vec<AgentEvent>, handle: &RunHandle, send: &impl Fn(AgentEvent)) -> Summary {
    let mut summary = Summary { steps: 0, session_id: String::new(), saw_error: false };
    for line in BufReader::new(stdout).lines().map_while(Result::ok) {
        handle.heard.store(true, Ordering::SeqCst);
        for event in parse(&line) {
            match &event {
                AgentEvent::Started { session_id } => summary.session_id = session_id.clone(),
                AgentEvent::ToolUse { .. } => summary.steps += 1,
                AgentEvent::Error { .. } => summary.saw_error = true,
                _ => {}
            }
            send(event);
        }
    }
    summary
}

fn finish(
    handle: &RunHandle,
    summary: Summary,
    started: Instant,
    stderr_text: &Arc<Mutex<String>>,
    stall_message: &str,
    send: &impl Fn(AgentEvent),
) {
    let status = wait_for_exit(handle);
    let stopped = handle.stopped.load(Ordering::SeqCst);
    if handle.stalled.load(Ordering::SeqCst) {
        send(AgentEvent::Error { message: stall_message.into() });
    } else if handle.timed_out.load(Ordering::SeqCst) {
        send(AgentEvent::Error { message: "Stopped after 10 minutes.".into() });
    } else if !stopped && !summary.saw_error && status.is_some_and(|status| !status.success()) {
        let stderr = stderr_text.lock().map(|text| text.clone()).unwrap_or_default();
        send(AgentEvent::Error { message: last_line(&stderr) });
    }
    send(AgentEvent::Done {
        seconds: started.elapsed().as_secs(),
        steps: summary.steps,
        session_id: summary.session_id,
        stopped,
    });
}

fn wait_for_exit(handle: &RunHandle) -> Option<std::process::ExitStatus> {
    loop {
        match handle.child.lock().ok()?.try_wait() {
            Ok(Some(status)) => return Some(status),
            Ok(None) => std::thread::sleep(Duration::from_millis(50)),
            Err(_) => return None,
        }
    }
}

pub fn last_line(stderr: &str) -> String {
    let line = stderr.lines().map(str::trim).filter(|line| !line.is_empty()).last();
    let text: String = line.unwrap_or("The agent stopped with an error.").chars().take(300).collect();
    text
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

fn kill(handle: &RunHandle) {
    if let Ok(mut child) = handle.child.lock() {
        let _ = child.kill();
    }
}

fn watch_time(runs: RunMap, thread_id: String, handle: Arc<RunHandle>, stall_after: Duration) {
    std::thread::spawn(move || {
        let started = Instant::now();
        loop {
            std::thread::sleep(Duration::from_millis(100));
            let still_running = runs.lock().map(|map| map.get(&thread_id).is_some_and(|item| Arc::ptr_eq(item, &handle))).unwrap_or(false);
            if !still_running {
                return;
            }
            let elapsed = started.elapsed();
            if elapsed >= stall_after && !handle.heard.load(Ordering::SeqCst) {
                handle.stalled.store(true, Ordering::SeqCst);
                return kill(&handle);
            }
            if elapsed >= TIME_LIMIT {
                handle.timed_out.store(true, Ordering::SeqCst);
                return kill(&handle);
            }
        }
    });
}

#[cfg(test)]
#[path = "run_tests.rs"]
mod tests;
