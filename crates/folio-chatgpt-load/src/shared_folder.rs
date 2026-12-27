//! One person with very many threads open at once, all on one sign-in that
//! keeps running out.
use crate::World;
use crate::browser::{Choice, sign_in};
use crate::checks::{token_file, whole_folder};
use crate::session::{Person, Session};
use crate::stats::Stats;
use folio_agent_chatgpt::ChatGpt;
use folio_agent_protocol::TurnStatus;
use std::sync::Barrier;
use std::time::Instant;

const ROUNDS: usize = 5;

pub fn run(world: &World, user: usize, sessions: usize) -> Stats {
    let dir = world.root.join(format!("user-{user}"));
    let _ = std::fs::create_dir_all(&dir);
    let chatgpt = ChatGpt::new(world.openai.addresses(), &dir);
    let mut stats = Stats::default();
    if let Err(problem) = sign_in(&world.openai, &chatgpt, user, Choice::Allow) {
        stats.errors.push(format!("shared folder: {problem:?}"));
        return stats;
    }
    let together = Barrier::new(sessions);
    let results: Vec<Stats> = std::thread::scope(|scope| {
        let workers: Vec<_> = (0..sessions)
            .map(|number| {
                let (dir, together) = (&dir, &together);
                scope.spawn(move || {
                    let mut stats = Stats::default();
                    let session = Session::open(world, dir, dir.join(format!("work-{number}")), user, None);
                    if let Err(problem) = rounds(world, user, number, session, together, &mut stats) {
                        stats.errors.push(format!("shared folder, session {number}: {problem}"));
                    }
                    stats
                })
            })
            .collect();
        workers.into_iter().map(|worker| worker.join().unwrap_or_default()).collect()
    });
    results.into_iter().for_each(|result| stats.merge(result));
    let renewals = world.openai.renewals(user);
    if renewals != ROUNDS {
        stats.errors.push(format!("shared folder: {renewals} renewals for {ROUNDS} times that the token ran out"));
    }
    stats.errors.extend(token_file(&dir).err());
    stats.errors.extend(whole_folder(&dir, user, true));
    chatgpt.sign_out();
    let _ = std::fs::remove_dir_all(&dir);
    stats
}

/// Keeps every date at the barrier, also after a problem: the others wait.
fn rounds(world: &World, user: usize, number: usize, session: Result<Session, String>, together: &Barrier, stats: &mut Stats) -> Result<(), String> {
    let mut problem = None;
    let mut session = session.map_err(|error| problem = Some(error)).ok();
    for round in 0..ROUNDS {
        if together.wait().is_leader() {
            world.openai.expire(user);
        }
        together.wait();
        let Some(open) = session.as_mut() else { continue };
        let task = if round == 0 { "work" } else { "hello" };
        let started = Instant::now();
        match open.turn(task, number * 100 + round, Person::Allows) {
            Ok(ended) if ended.status == TurnStatus::Completed => stats.record("shared folder", started.elapsed()),
            Ok(ended) => problem = Some(format!("round {round} ended as {:?}", ended.status)),
            Err(error) => problem = Some(error),
        }
    }
    if let Some(open) = session {
        open.close()?;
    }
    problem.map_or(Ok(()), Err)
}
