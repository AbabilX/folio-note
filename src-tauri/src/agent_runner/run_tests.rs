use super::*;
use crate::agent_runner::parse_claude::parse_claude_line;
use std::path::PathBuf;
use std::sync::mpsc;

fn shell_run(script: &str) -> PreparedRun {
    PreparedRun {
        program: PathBuf::from("/bin/sh"),
        args: vec!["-c".into(), script.into()],
        work_dir: std::env::temp_dir(),
        cleanup: Vec::new(),
        parse: parse_claude_line,
        stall_after: Duration::from_secs(5),
        stall_message: "stalled",
    }
}

fn collect(runs: &RunMap, thread: &str, run: PreparedRun) -> mpsc::Receiver<AgentEvent> {
    let (sender, receiver) = mpsc::channel();
    start(runs, thread, run, move |event| {
        let _ = sender.send(event);
    })
    .unwrap();
    receiver
}

fn until_done(receiver: &mpsc::Receiver<AgentEvent>) -> Vec<AgentEvent> {
    let mut events = Vec::new();
    while let Ok(event) = receiver.recv_timeout(Duration::from_secs(10)) {
        let done = matches!(event, AgentEvent::Done { .. });
        events.push(event);
        if done {
            break;
        }
    }
    events
}

#[test]
fn streams_parsed_events_and_counts_steps() {
    let fixture = concat!(env!("CARGO_MANIFEST_DIR"), "/src/agent_runner/fixtures/claude.jsonl");
    let runs = RunMap::default();
    let events = until_done(&collect(&runs, "stream", shell_run(&format!("cat '{fixture}'"))));
    match events.last() {
        Some(AgentEvent::Done { steps, session_id, stopped, .. }) => {
            assert_eq!(*steps, 2);
            assert_eq!(session_id, "11111111-2222-3333-4444-555555555555");
            assert!(!stopped);
        }
        other => panic!("no done event: {other:?}"),
    }
}

#[test]
fn failed_process_reports_its_last_error_line() {
    let runs = RunMap::default();
    let events = until_done(&collect(&runs, "fail", shell_run("echo 'first' >&2; echo 'Not logged in' >&2; exit 3")));
    assert_eq!(events[0], AgentEvent::Error { message: "Not logged in".into() });
}

#[test]
fn stop_kills_the_process_and_one_run_per_thread() {
    let runs = RunMap::default();
    let receiver = collect(&runs, "stop", shell_run("sleep 30"));
    let second = start(&runs, "stop", shell_run("true"), |_| {});
    assert!(second.is_err());
    stop(&runs, "stop");
    let events = until_done(&receiver);
    assert!(matches!(events.last(), Some(AgentEvent::Done { stopped: true, .. })));
    assert!(events.iter().all(|event| !matches!(event, AgentEvent::Error { .. })));
    std::thread::sleep(Duration::from_millis(100));
    assert!(runs.lock().unwrap().is_empty());
}

#[test]
fn last_line_skips_blank_lines() {
    assert_eq!(last_line("a\n\n  b  \n\n"), "b");
    assert_eq!(last_line(""), "The agent stopped with an error.");
}

#[test]
fn a_silent_process_is_killed_with_the_setup_hint() {
    let runs = RunMap::default();
    let mut run = shell_run("sleep 30");
    run.stall_after = Duration::from_millis(300);
    let events = until_done(&collect(&runs, "silent", run));
    assert_eq!(events[0], AgentEvent::Error { message: "stalled".into() });
}
