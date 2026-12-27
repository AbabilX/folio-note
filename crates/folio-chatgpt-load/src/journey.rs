//! What one simulated person does, from the first sign-in to the last sign-out.
use crate::World;
use crate::browser::{Choice, sign_in};
use crate::checks::{foreign_mark, mark, token_file, whole_folder};
use crate::session::{Ended, Person, Session, saved_page};
use crate::stats::Stats;
use folio_agent_chatgpt::{ChatGpt, Problem, SignInState};
use folio_agent_protocol::TurnStatus;
use std::path::PathBuf;
use std::time::Instant;

/// Everyone does three of these, each person other ones.
const EVENTS: [&str; 8] = ["deny", "stop", "expire", "disconnect", "limit", "drop", "busy429", "busy503"];

struct Life<'a> {
    world: &'a World,
    user: usize,
    dir: PathBuf,
    chatgpt: ChatGpt,
    stats: Stats,
    turns: usize,
}

pub fn live(world: &World, user: usize) -> Stats {
    let dir = world.root.join(format!("user-{user}"));
    let _ = std::fs::create_dir_all(&dir);
    let chatgpt = ChatGpt::new(world.openai.addresses(), &dir);
    let mut life = Life { world, user, dir: dir.clone(), chatgpt, stats: Stats::default(), turns: 0 };
    if let Err(problem) = life.all() {
        life.stats.errors.push(format!("user {user}: {problem}"));
    }
    let still_in = life.chatgpt.status().state == SignInState::SignedIn;
    let left = whole_folder(&dir, user, still_in);
    life.stats.errors.extend(left);
    let _ = std::fs::remove_dir_all(&dir);
    life.stats
}

fn expect<T: PartialEq + std::fmt::Debug>(what: &str, got: T, wanted: T) -> Result<(), String> {
    if got == wanted { Ok(()) } else { Err(format!("{what}: {got:?} instead of {wanted:?}")) }
}

impl Life<'_> {
    fn all(&mut self) -> Result<(), String> {
        if self.user % 4 == 1 {
            expect("decline", self.browser(Choice::Decline).err(), Some(Problem::Declined))?;
            expect("after a decline", self.chatgpt.status().state, SignInState::SignedOut)?;
        }
        if self.user % 5 == 2 {
            expect("cancel", self.browser(Choice::Cancel).err(), Some(Problem::Cancelled))?;
        }
        self.sign_in()?;
        let mut session = self.open(None)?;
        let work = self.turn(&mut session, "work", Person::Allows)?;
        if !work.text.contains("first line") {
            return Err(format!("the page did not come back: {}", work.text));
        }
        self.completed(&mut session, "approve", Person::Allows)?;
        for step in 0..3 {
            self.happen(&mut session, EVENTS[(self.user + step * 3) % EVENTS.len()])?;
        }
        self.completed(&mut session, "hello", Person::Allows)?;
        let id = session.id();
        session.close()?;
        self.check_notes()?;
        self.sign_out()?;
        if self.user % 2 == 0 {
            self.sign_in()?;
            let mut session = self.open(id)?;
            self.completed(&mut session, "again", Person::Allows)?;
            session.close()?;
            self.stats.errors.extend(whole_folder(&self.dir, self.user, true));
            self.sign_out()?;
        }
        Ok(())
    }

    fn timed<T>(&mut self, what: &str, work: impl FnOnce(&Self) -> T) -> T {
        let started = Instant::now();
        let result = work(self);
        self.stats.record(what, started.elapsed());
        result
    }

    fn browser(&mut self, choice: Choice) -> Result<(), Problem> {
        let done = sign_in(&self.world.openai, &self.chatgpt, self.user, choice).map(|_| ());
        token_file(&self.dir).unwrap_or_else(|problem| self.stats.errors.push(format!("user {}: {problem}", self.user)));
        done
    }

    fn sign_in(&mut self) -> Result<(), String> {
        let status = self.timed("sign-in", |life| sign_in(&life.world.openai, &life.chatgpt, life.user, Choice::Allow)).map_err(|problem| format!("sign-in: {problem:?}"))?;
        expect("email", status.email, format!("{}@example.com", mark(self.user)))?;
        token_file(&self.dir)
    }

    fn sign_out(&mut self) -> Result<(), String> {
        let told = self.timed("sign-out", |life| life.chatgpt.sign_out());
        expect("sign-out", (told.reached_server, self.chatgpt.status().state), (true, SignInState::SignedOut))?;
        token_file(&self.dir)
    }

    fn open(&mut self, resume: Option<String>) -> Result<Session, String> {
        self.timed("open thread", |life| Session::open(life.world, &life.dir, life.dir.join("work"), life.user, resume))
    }

    fn turn(&mut self, session: &mut Session, task: &str, person: Person) -> Result<Ended, String> {
        self.turns += 1;
        let started = Instant::now();
        let ended = session.turn(task, self.turns, person)?;
        self.stats.record(&format!("turn {task}"), started.elapsed());
        token_file(&self.dir)?;
        Ok(ended)
    }

    fn completed(&mut self, session: &mut Session, task: &str, person: Person) -> Result<(), String> {
        let ended = self.turn(session, task, person)?;
        expect(task, ended.status, TurnStatus::Completed)
    }

    fn happen(&mut self, session: &mut Session, event: &str) -> Result<(), String> {
        match event {
            "deny" => self.completed(session, "deny", Person::Denies),
            "stop" => {
                let ended = self.turn(session, "stop", Person::Stops)?;
                expect("stop", ended.status, TurnStatus::Cancelled)
            }
            "expire" => {
                let before = self.world.openai.renewals(self.user);
                self.world.openai.expire(self.user);
                self.completed(session, "renew", Person::Allows)?;
                expect("renewals", self.world.openai.renewals(self.user), before + 1)
            }
            "disconnect" => {
                self.world.openai.disconnect(self.user);
                let ended = self.turn(session, "revoked", Person::Allows)?;
                expect("disconnected", (ended.status, ended.action.as_deref()), (TurnStatus::Failed, Some("sign_in")))?;
                expect("disconnected", self.chatgpt.status().state, SignInState::Ended)?;
                self.sign_in()
            }
            "limit" => {
                let ended = self.turn(session, "limit", Person::Allows)?;
                expect("limit", (ended.status, ended.action.as_deref()), (TurnStatus::Failed, Some("manage_usage")))
            }
            "drop" => {
                let ended = self.turn(session, "drop", Person::Allows)?;
                expect("drop", ended.status, TurnStatus::Failed)
            }
            busy => self.completed(session, busy, Person::Allows),
        }
    }

    /// The allowed edit is in the notes, the denied one is not.
    fn check_notes(&mut self) -> Result<(), String> {
        let page = saved_page(self.world, &self.dir)?;
        if !page.contains("approved-2") || page.matches("approved-").count() != 1 || page.contains("denied-") {
            return Err(format!("the notes are not as the person allowed: {page}"));
        }
        match foreign_mark(&page, self.user) {
            Some(other) => Err(format!("the page holds {other}")),
            None => Ok(()),
        }
    }
}
