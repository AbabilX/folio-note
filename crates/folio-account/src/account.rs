use crate::account_file::{AccountFile, SavedAccount};
use crate::answer_page::Page;
use crate::config::Config;
use crate::picture::Picture;
use crate::renew::with_live_token;
use crate::server::{Server, ServerError};
use crate::sign_in::{SignIn, Waiting};
use crate::status::{AccountState, AccountStatus, Problem, SignedOut};
use std::path::Path;
use std::sync::{Mutex, MutexGuard, PoisonError};

/// The account this copy of Folio Note is signed in to, if any.
pub struct Account {
    /// None in a build without addresses: nothing here ever asks anyone then.
    server: Option<Server>,
    file: AccountFile,
    picture: Picture,
    /// One question about the saved sign-in at a time, so its tokens are never
    /// swapped twice at once.
    asking: Mutex<()>,
    waiting: Mutex<Option<Waiting>>,
}

fn hold<T>(lock: &Mutex<T>) -> MutexGuard<'_, T> {
    lock.lock().unwrap_or_else(PoisonError::into_inner)
}

impl Account {
    pub fn new(config: Option<Config>, data_dir: &Path, version: &str) -> Self {
        Self {
            server: config.map(|config| Server::new(config, version)),
            file: AccountFile::in_dir(data_dir),
            picture: Picture::in_dir(data_dir),
            asking: Mutex::default(),
            waiting: Mutex::default(),
        }
    }

    /// What is known here, without asking the server.
    pub fn status(&self) -> AccountStatus {
        let saved = self.server.as_ref().and_then(|server| self.file.load(&server.config().api));
        let state = match &saved {
            None => AccountState::SignedOut,
            Some(saved) if saved.ended => AccountState::Ended,
            Some(_) => AccountState::SignedIn,
        };
        let picture = saved.as_ref().and_then(|_| self.picture.as_data_url());
        let SavedAccount { name, username, .. } = saved.unwrap_or_default();
        AccountStatus { available: self.server.is_some(), state, name, username, picture }
    }

    /// Opens the browser and waits until the person is back, at most 5 minutes.
    pub fn sign_in(&self, open: impl Fn(&str) -> Result<(), String>) -> Result<AccountStatus, Problem> {
        let server = self.server.as_ref().ok_or(Problem::Unavailable)?;
        let sign_in = SignIn::prepare(server.config()).ok_or(Problem::Unavailable)?;
        if let Some(older) = hold(&self.waiting).replace(sign_in.waiting.clone()) {
            older.cancel();
        }
        let outcome = self.finish(server, &sign_in, open);
        let mut waiting = hold(&self.waiting);
        if waiting.as_ref().is_some_and(|waiting| waiting.is_same(&sign_in.waiting)) {
            *waiting = None;
        }
        outcome.map(|()| self.status())
    }

    fn finish(&self, server: &Server, sign_in: &SignIn, open: impl Fn(&str) -> Result<(), String>) -> Result<(), Problem> {
        open(&sign_in.waiting.url).map_err(|_| Problem::NoBrowser)?;
        let (code, browser) = sign_in.wait_for_code()?;
        match self.take_account(server, sign_in, &code) {
            Ok(saved) => {
                browser.show(Page::SignedIn);
                self.keep_picture(server, &saved);
                Ok(())
            }
            Err(problem) => {
                browser.show(Page::Failed);
                Err(problem)
            }
        }
    }

    /// Swaps the code for tokens and saves them with the person's name.
    fn take_account(&self, server: &Server, sign_in: &SignIn, code: &str) -> Result<SavedAccount, Problem> {
        let tokens = server.exchange(code, &sign_in.secrets.verifier, &sign_in.redirect_uri()).map_err(|error| match error {
            ServerError::Ended => Problem::Refused,
            _ => Problem::Unreachable,
        })?;
        let mut saved = SavedAccount { server: server.config().api.clone(), ..SavedAccount::default() };
        saved.set_tokens(tokens);
        let kept = server.me(&saved.access_token).map_err(|_| Problem::Unreachable).and_then(|person| {
            (saved.name, saved.username) = (person.name, person.username);
            if sign_in.waiting.is_cancelled() {
                return Err(Problem::Cancelled);
            }
            self.picture.delete();
            saved.picture_url = person.picture_url;
            if self.file.save(&saved) { Ok(()) } else { Err(Problem::NotSaved) }
        });
        if let Err(problem) = kept {
            // Nothing of a half-finished sign-in stays in the device list.
            let _ = server.sign_out(&saved.access_token);
            return Err(problem);
        }
        Ok(saved)
    }

    /// Asks the server whether the sign-in still stands and who it is. Does
    /// nothing when signed out. Trouble on the way never signs anyone out.
    pub fn refresh(&self) -> AccountStatus {
        if let Some(server) = &self.server {
            let _asking = hold(&self.asking);
            if let Some(saved) = self.file.load(&server.config().api).filter(|saved| !saved.ended) {
                self.ask_who(server, saved);
            }
        }
        self.status()
    }

    /// Makes one request with a token that works, for sharing a page. The token
    /// must only go to the API of this account.
    pub fn with_token<T>(&self, request: impl Fn(&str) -> Result<T, ServerError>) -> Result<T, ServerError> {
        let server = self.server.as_ref().ok_or(ServerError::Ended)?;
        let _asking = hold(&self.asking);
        let mut saved = self.file.load(&server.config().api).filter(|saved| !saved.ended).ok_or(ServerError::Ended)?;
        let keep = |before: &str, saved: &SavedAccount| self.file.update(before, saved);
        let answer = with_live_token(server, &mut saved, keep, request);
        if matches!(answer, Err(ServerError::Ended)) {
            let before = saved.refresh_token.clone();
            saved.end();
            self.file.update(&before, &saved);
        }
        answer
    }

    fn ask_who(&self, server: &Server, mut saved: SavedAccount) {
        let keep = |before: &str, saved: &SavedAccount| self.file.update(before, saved);
        let answer = with_live_token(server, &mut saved, keep, |token| server.me(token));
        let before = saved.refresh_token.clone();
        match answer {
            Ok(person) => {
                let same_picture = saved.picture_url == person.picture_url && self.picture.exists();
                (saved.name, saved.username, saved.picture_url) = (person.name, person.username, person.picture_url);
                if self.file.update(&before, &saved) && !same_picture {
                    self.keep_picture(server, &saved);
                }
            }
            Err(ServerError::Ended) => {
                saved.end();
                self.file.update(&before, &saved);
            }
            Err(_) => {}
        }
    }

    fn keep_picture(&self, server: &Server, saved: &SavedAccount) {
        let new = if saved.picture_url.is_empty() { None } else { server.picture(&saved.picture_url) };
        let still_here = self.file.load(&saved.server).is_some_and(|now| now.refresh_token == saved.refresh_token);
        if !still_here || !new.is_some_and(|bytes| self.picture.save(&bytes)) {
            self.picture.delete();
        }
    }

    /// Signs out here at once, whatever the server says, and then tells it.
    pub fn sign_out(&self) -> SignedOut {
        let Some(server) = &self.server else { return SignedOut { reached_server: true } };
        let live = self.file.take(&server.config().api).filter(|saved| !saved.ended);
        self.picture.delete();
        let reached_server = live.is_none_or(|mut saved| {
            let told = with_live_token(server, &mut saved, |_, _| true, |token| server.sign_out(token));
            matches!(told, Ok(()) | Err(ServerError::Ended))
        });
        SignedOut { reached_server }
    }

    /// Removes what is left of an ended sign-in.
    pub fn forget(&self) {
        if let Some(server) = &self.server {
            self.file.take(&server.config().api);
            self.picture.delete();
        }
    }

    /// Opens the page of the waiting sign-in once more. False when none waits.
    pub fn open_again(&self, open: impl Fn(&str) -> Result<(), String>) -> bool {
        let waiting = hold(&self.waiting).clone();
        waiting.is_some_and(|waiting| open(&waiting.url).is_ok())
    }

    pub fn cancel(&self) {
        if let Some(waiting) = hold(&self.waiting).as_ref() {
            waiting.cancel();
        }
    }
}
