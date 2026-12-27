use crate::auth_server::Tokens;
use folio_account::private_file;
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::sync::{Mutex, PoisonError};

pub const CHATGPT_FILE: &str = "chatgpt.json";
pub const PLAN_SCOPE: &str = "chatgpt.tokens.use.direct";
const MAX_BYTES: u64 = 256 * 1024;

/// One change of the file at a time, whichever session makes it. Never held
/// while a request is on its way.
static CHANGING: Mutex<()> = Mutex::new(());

/// Everything Folio Note keeps about ChatGPT. Not `Debug`, so its tokens
/// cannot be printed by mistake.
#[derive(Clone, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct Saved {
    /// Names this copy of Folio Note to OpenAI. Made once, tells nothing.
    pub host_id: String,
    pub model: String,
    pub welcomed: bool,
    pub account: Option<SavedAccount>,
}

#[derive(Clone, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct SavedAccount {
    pub issuer: String,
    pub subject: String,
    pub email: String,
    /// The registration OpenAI made for this person. Used again at every sign-in.
    pub client_id: String,
    pub id_token: String,
    pub access_token: String,
    pub refresh_token: String,
    pub scopes: Vec<String>,
    /// When the access token stops working, in seconds since 1970.
    pub expires_at: u64,
    /// The last sign-in worked, but plan use was not allowed.
    pub plan_declined: bool,
    /// OpenAI ended the session. Access and refresh token are gone then.
    pub ended: bool,
}

impl SavedAccount {
    pub fn signed_in(&self) -> bool {
        !self.refresh_token.is_empty() && !self.client_id.is_empty() && self.scopes.iter().any(|scope| scope == PLAN_SCOPE)
    }

    pub fn set_tokens(&mut self, tokens: Tokens) {
        self.access_token = tokens.access;
        self.refresh_token = tokens.refresh;
        self.expires_at = tokens.expires_at;
        if let Some(scopes) = tokens.scopes {
            self.scopes = scopes;
        }
    }

    pub fn end(&mut self) {
        (self.access_token, self.refresh_token, self.expires_at) = (String::new(), String::new(), 0);
        self.ended = true;
    }
}

pub struct AccountFile {
    path: PathBuf,
}

impl AccountFile {
    pub fn in_dir(data_dir: &Path) -> Self {
        Self { path: data_dir.join(CHATGPT_FILE) }
    }

    /// A missing or damaged file, or a link to another place, counts as empty.
    pub fn load(&self) -> Saved {
        let real_file = std::fs::symlink_metadata(&self.path).is_ok_and(|found| found.is_file());
        let bytes = real_file.then(|| private_file::read(&self.path, MAX_BYTES)).flatten();
        bytes.and_then(|bytes| serde_json::from_slice(&bytes).ok()).unwrap_or_default()
    }

    pub fn signed_in(&self) -> Option<SavedAccount> {
        self.load().account.filter(SavedAccount::signed_in)
    }

    /// Reads, changes and writes in one step. None when it could not be saved.
    pub fn change<T>(&self, edit: impl FnOnce(&mut Saved) -> T) -> Option<T> {
        let _changing = CHANGING.lock().unwrap_or_else(PoisonError::into_inner);
        let mut saved = self.load();
        let result = edit(&mut saved);
        let bytes = serde_json::to_vec_pretty(&saved).ok()?;
        private_file::write(&self.path, &bytes).ok()?;
        Some(result)
    }

    /// Changes the account only while it still has this refresh token: the
    /// person may have signed out while the server was asked. False when not.
    pub fn change_account(&self, refresh_token: &str, edit: impl FnOnce(&mut SavedAccount)) -> Option<bool> {
        self.change(|saved| match saved.account.as_mut().filter(|account| account.refresh_token == refresh_token) {
            Some(account) => {
                edit(account);
                true
            }
            None => false,
        })
    }

    /// When even an empty sign-in cannot be written, the tokens go this way.
    pub fn delete(&self) {
        let _ = std::fs::remove_file(&self.path);
    }
}
