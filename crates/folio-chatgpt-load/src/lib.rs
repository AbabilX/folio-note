//! Simulated people who use the ChatGPT agent all at once. Each has a data
//! folder, an account and the real `folio-mcp`. OpenAI is a stand-in on this
//! computer; nothing goes to the internet and no real notes are touched.
mod browser;
mod checks;
mod journey;
mod openai;
mod openai_tokens;
mod outcome;
mod replies;
mod resources;
mod session;
mod shared_folder;
#[path = "../../folio-agent-chatgpt/tests/support/signing.rs"]
mod signing;
#[path = "../../folio-mcp-load/src/stats.rs"]
pub mod stats;
mod wire;

use openai::FakeOpenAi;
pub use outcome::Outcome;
use resources::{Sampler, count, settle};
use stats::Stats;
use std::path::PathBuf;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Instant;

#[derive(Clone)]
pub struct Options {
    /// The real `folio-mcp`.
    pub mcp: PathBuf,
    pub users: usize,
    pub at_once: usize,
    /// How many sessions share one sign-in in the last part.
    pub sessions: usize,
}

/// How much more memory the second half of the people may need. With only a few
/// people there is no telling: the first hundreds fill the allocator.
const MOST_GROWTH_MB: usize = 30;
const ENOUGH_PEOPLE: usize = 500;

/// What all simulated people share.
pub struct World {
    pub openai: FakeOpenAi,
    pub mcp: PathBuf,
    pub root: PathBuf,
}

pub fn run(options: &Options) -> Outcome {
    let root = std::env::temp_dir().join(format!("folio-gpt-load-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&root);
    std::fs::create_dir_all(&root).expect("temp dir");
    let world = Arc::new(World { openai: FakeOpenAi::start(), mcp: options.mcp.clone(), root: root.clone() });
    // The first person warms everything up, so the start is a fair one.
    let mut stats = journey::live(&world, 0);
    settle(0);
    let before = count();
    let sampler = Sampler::start();
    let started = Instant::now();

    let (people, half_mb) = everybody(&world, options);
    stats.merge(people);
    let people_seconds = started.elapsed().as_secs_f64();
    let after_people = settle(before.threads + 1);
    if options.sessions > 0 {
        stats.merge(shared_folder::run(&world, options.users + 1, options.sessions));
    }
    let after = settle(before.threads + 1);
    let peak = sampler.stop();

    stats.errors.extend(world.openai.problems());
    stats.errors.extend(after_people.leaks(&before, "after the people"));
    stats.errors.extend(after.leaks(&before, "after the shared folder"));
    if options.users >= ENOUGH_PEOPLE && after_people.mb > half_mb + MOST_GROWTH_MB {
        stats.errors.push(format!("memory grew from {half_mb} MB halfway to {} MB", after_people.mb));
    }
    let left = std::fs::read_dir(&root).map(|list| list.count()).unwrap_or(0);
    if left > 0 {
        stats.errors.push(format!("{left} data folders were left behind"));
    }
    let _ = std::fs::remove_dir_all(&root);
    Outcome { users: options.users + 1, turns: world.openai.turns(), people_seconds, seconds: started.elapsed().as_secs_f64(), before, half_mb, after, peak, stats }
}

fn everybody(world: &Arc<World>, options: &Options) -> (Stats, usize) {
    let next = AtomicUsize::new(1);
    let all = Mutex::new(Stats::default());
    let half_mb = AtomicUsize::new(0);
    std::thread::scope(|scope| {
        for _ in 0..options.at_once {
            scope.spawn(|| {
                loop {
                    let user = next.fetch_add(1, Ordering::SeqCst);
                    if user > options.users {
                        return;
                    }
                    if user == options.users.div_ceil(2) {
                        half_mb.store(count().mb, Ordering::SeqCst);
                    }
                    let stats = journey::live(world, user);
                    all.lock().unwrap().merge(stats);
                }
            });
        }
    });
    (all.into_inner().unwrap(), half_mb.into_inner())
}
