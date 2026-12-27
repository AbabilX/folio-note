//! What this program holds: threads, open files, child processes, listeners
//! and memory, as macOS counts them.
use std::process::Command;
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};
use std::thread::JoinHandle;
use std::time::{Duration, Instant};

const SETTLE_WAIT: Duration = Duration::from_secs(15);

#[derive(Clone, Debug, Default)]
pub struct Count {
    pub threads: usize,
    pub files: usize,
    pub children: usize,
    pub listeners: usize,
    pub mb: usize,
}

#[derive(Clone, Debug, Default)]
pub struct Peak {
    pub own_mb: usize,
    pub children_mb: usize,
    pub children: usize,
    pub threads: usize,
}

fn output(program: &str, args: &[&str]) -> String {
    Command::new(program).args(args).output().map(|done| String::from_utf8_lossy(&done.stdout).into_owned()).unwrap_or_default()
}

/// Memory of this program and of each `folio-mcp`, in KB. Dead ones that nobody
/// collected count too.
fn memory() -> (usize, Vec<usize>) {
    let me = std::process::id().to_string();
    let (mut own, mut children) = (0, Vec::new());
    for line in output("ps", &["-axo", "pid=,ppid=,rss=,comm="]).lines() {
        let words: Vec<&str> = line.split_whitespace().collect();
        let [pid, parent, kb, name, ..] = words[..] else { continue };
        let kb = kb.parse().unwrap_or(0);
        if pid == me {
            own = kb;
        } else if parent == me && !name.ends_with("ps") {
            children.push(kb);
        }
    }
    (own, children)
}

fn threads() -> usize {
    output("ps", &["-M", "-p", &std::process::id().to_string()]).lines().count().saturating_sub(1)
}

pub fn count() -> Count {
    let (own, children) = memory();
    let listeners = output("lsof", &["-nP", "-a", "-p", &std::process::id().to_string(), "-iTCP", "-sTCP:LISTEN", "-Fn"]);
    let files = std::fs::read_dir("/dev/fd").map(|list| list.count()).unwrap_or(0);
    Count { threads: threads(), files, children: children.len(), listeners: listeners.lines().filter(|line| line.starts_with('n')).count(), mb: own / 1024 }
}

/// Waits until only `threads` are left, or until waiting makes no sense.
pub fn settle(threads: usize) -> Count {
    let until = Instant::now() + if threads == 0 { Duration::from_secs(1) } else { SETTLE_WAIT };
    loop {
        let now = count();
        if (threads > 0 && now.threads <= threads && now.children == 0) || Instant::now() >= until {
            return now;
        }
        std::thread::sleep(Duration::from_millis(200));
    }
}

impl Count {
    pub fn line(&self) -> String {
        format!("{} threads, {} files, {} folio-mcp, {} listeners, {} MB", self.threads, self.files, self.children, self.listeners, self.mb)
    }

    pub fn leaks(&self, before: &Count, when: &str) -> Vec<String> {
        let pairs = [("threads", self.threads, before.threads + 1), ("files", self.files, before.files + 2), ("folio-mcp", self.children, 0), ("listeners", self.listeners, before.listeners)];
        pairs.into_iter().filter(|(_, now, most)| now > most).map(|(what, now, most)| format!("{when}: {now} {what} are open, at most {most} expected")).collect()
    }
}

/// Looks at the memory twice a second.
pub struct Sampler {
    stop: Arc<AtomicBool>,
    worker: JoinHandle<Peak>,
}

impl Sampler {
    pub fn start() -> Self {
        let stop = Arc::new(AtomicBool::new(false));
        let seen = stop.clone();
        let worker = std::thread::spawn(move || {
            let mut peak = Peak::default();
            while !seen.load(Ordering::SeqCst) {
                let (own, children) = memory();
                peak.own_mb = peak.own_mb.max(own / 1024);
                peak.children_mb = peak.children_mb.max(children.iter().sum::<usize>() / 1024);
                peak.children = peak.children.max(children.len());
                peak.threads = peak.threads.max(threads());
                std::thread::sleep(Duration::from_millis(500));
            }
            peak
        });
        Self { stop, worker }
    }

    pub fn stop(self) -> Peak {
        self.stop.store(true, Ordering::SeqCst);
        self.worker.join().unwrap_or_default()
    }
}
