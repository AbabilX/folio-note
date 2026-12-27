use crate::account_file::AccountFile;
use crate::addresses::Addresses;
use crate::auth_server::AuthServer;
use crate::http::{quick_agent, read_ok, trouble_of};
use crate::live_token::live_token;
use crate::models::{Model, is_model_id, parse_models};
use crate::sign_in::SignIn;
use crate::status::{Problem, SignInState, SignedOut, Status};
use crate::trouble::Trouble;
use folio_account::{Page, Waiting};
use folio_agent_openrouter::TurnError;
use std::path::Path;
use std::sync::{Mutex, MutexGuard, PoisonError};

const MAX_MODEL_LIST_BYTES: u64 = 4 * 1024 * 1024;

/// The ChatGPT account of this copy of Folio Note, if any.
pub struct ChatGpt {
    addresses: Addresses,
    server: AuthServer,
    file: AccountFile,
    waiting: Mutex<Option<Waiting>>,
}

/// `urn:uuid:` and a random UUID (version 4).
fn new_host_id() -> Option<String> {
    let mut bytes = [0u8; 16];
    getrandom::fill(&mut bytes).ok()?;
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    let hex: String = bytes.iter().map(|byte| format!("{byte:02x}")).collect();
    Some(format!("urn:uuid:{}-{}-{}-{}-{}", &hex[..8], &hex[8..12], &hex[12..16], &hex[16..20], &hex[20..]))
}

impl ChatGpt {
    pub fn new(addresses: Addresses, data_dir: &Path) -> Self {
        Self { server: AuthServer::new(addresses.clone()), addresses, file: AccountFile::in_dir(data_dir), waiting: Mutex::default() }
    }

    /// What is known here, without asking OpenAI.
    pub fn status(&self) -> Status {
        let saved = self.file.load();
        let account = saved.account.unwrap_or_default();
        let state = match (account.signed_in(), account.ended) {
            (true, _) => SignInState::SignedIn,
            (false, true) => SignInState::Ended,
            (false, false) => SignInState::SignedOut,
        };
        Status { state, email: account.email, model: saved.model, show_welcome: state == SignInState::SignedIn && !saved.welcomed }
    }

    /// Opens the browser and waits until the person is back. `another` signs in
    /// with a different account than the one used last.
    pub fn sign_in(&self, another: bool, open: impl Fn(&str) -> Result<(), String>) -> Result<Status, Problem> {
        let made = new_host_id().ok_or(Problem::NotSaved)?;
        let saved = self.file.change(|saved| {
            if saved.host_id.is_empty() {
                saved.host_id = made;
            }
            saved.clone()
        });
        let sign_in = SignIn::prepare(&self.addresses, saved.ok_or(Problem::NotSaved)?, another).ok_or(Problem::Unreachable)?;
        if let Some(older) = self.waiting().replace(sign_in.waiting.clone()) {
            older.cancel();
        }
        let outcome = self.finish(&sign_in, open);
        let mut waiting = self.waiting();
        if waiting.as_ref().is_some_and(|waiting| waiting.is_same(&sign_in.waiting)) {
            *waiting = None;
        }
        outcome.map(|()| self.status())
    }

    fn finish(&self, sign_in: &SignIn, open: impl Fn(&str) -> Result<(), String>) -> Result<(), Problem> {
        open(&sign_in.waiting.url).map_err(|_| Problem::NoBrowser)?;
        let (returned, browser) = sign_in.wait()?;
        let outcome = sign_in.take_account(&self.server, &returned).and_then(|account| {
            let (client_id, refresh, declined) = (account.client_id.clone(), account.refresh_token.clone(), account.plan_declined);
            let problem = if sign_in.waiting.is_cancelled() {
                Problem::Cancelled
            } else if self.file.change(|saved| saved.account = Some(account)).is_none() {
                Problem::NotSaved
            } else if declined {
                return Err(Problem::Declined);
            } else {
                return Ok(());
            };
            self.server.revoke(&client_id, &refresh);
            Err(problem)
        });
        browser.show(if outcome.is_ok() { Page::SignedIn } else { Page::Failed });
        outcome
    }

    fn waiting(&self) -> MutexGuard<'_, Option<Waiting>> {
        self.waiting.lock().unwrap_or_else(PoisonError::into_inner)
    }

    /// Opens the page of the waiting sign-in once more. False when none waits.
    pub fn open_again(&self, open: impl Fn(&str) -> Result<(), String>) -> bool {
        let waiting = self.waiting().clone();
        waiting.is_some_and(|waiting| open(&waiting.url).is_ok())
    }

    pub fn cancel(&self) {
        if let Some(waiting) = self.waiting().as_ref() {
            waiting.cancel();
        }
    }

    /// Signs out here at once and then tells OpenAI. The registration stays,
    /// as OpenAI asks, for the next sign-in of the same account.
    pub fn sign_out(&self) -> SignedOut {
        let mut old = None;
        let kept = self.file.change(|saved| {
            if let Some(account) = &mut saved.account {
                old = Some(account.clone());
                account.end();
                account.ended = false;
                account.id_token.clear();
            }
        });
        if kept.is_none() {
            self.file.delete();
        }
        let live = old.filter(|account| !account.refresh_token.is_empty());
        SignedOut { reached_server: live.is_none_or(|account| self.server.revoke(&account.client_id, &account.refresh_token)) }
    }

    pub fn set_model(&self, model: &str) -> Result<Status, String> {
        if !is_model_id(model) {
            return Err("That model name is not valid".into());
        }
        self.file.change(|saved| saved.model = model.to_string()).ok_or("Folio Note could not save the ChatGPT settings")?;
        Ok(self.status())
    }

    pub fn welcome_seen(&self) -> Result<Status, String> {
        self.file.change(|saved| saved.welcomed = true).ok_or("Folio Note could not save the ChatGPT settings")?;
        Ok(self.status())
    }

    /// The models of this account, as OpenAI lists them right now.
    pub fn models(&self) -> Result<Vec<Model>, TurnError> {
        self.ask_models().map_err(|trouble| trouble.told())
    }

    pub(crate) fn ask_models(&self) -> Result<Vec<Model>, Trouble> {
        self.with_token(|token| {
            let request = quick_agent().get(&format!("{}/models", self.addresses.api)).set("Authorization", &format!("Bearer {token}"));
            let text = read_ok(request.call().map_err(trouble_of)?, MAX_MODEL_LIST_BYTES)?;
            parse_models(&text).ok_or(Trouble::Broken)
        })
    }

    /// Makes one request, and once more with a new token when OpenAI turned the
    /// first one down.
    pub(crate) fn with_token<T>(&self, request: impl Fn(&str) -> Result<T, Trouble>) -> Result<T, Trouble> {
        let token = live_token(&self.server, &self.file, None)?;
        match request(&token) {
            Err(trouble) if trouble.is_refused_token() => request(&live_token(&self.server, &self.file, Some(&token))?),
            answer => answer,
        }
    }
}
