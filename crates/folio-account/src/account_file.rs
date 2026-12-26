use crate::private_file;
use crate::server::Tokens;
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::sync::{Mutex, MutexGuard, PoisonError};

/// The ending keeps the file out of git and out of the agents' `attach_file`.
const FILE: &str = "account.key";
const MAX_BYTES: u64 = 64 * 1024;

/// The saved sign-in. Not `Debug`, so its tokens cannot be printed by mistake.
#[derive(Clone, Default, Serialize, Deserialize)]
pub struct SavedAccount {
    /// The API these tokens are from. They are never sent anywhere else.
    pub server: String,
    pub access_token: String,
    pub refresh_token: String,
    /// When the access token stops working, in seconds since 1970.
    pub expires_at: u64,
    pub name: String,
    pub username: String,
    pub picture_url: String,
    /// The session was ended elsewhere. The tokens are gone then.
    pub ended: bool,
}

impl SavedAccount {
    pub fn set_tokens(&mut self, tokens: Tokens) {
        self.access_token = tokens.access;
        self.refresh_token = tokens.refresh;
        self.expires_at = tokens.expires_at;
    }

    pub fn end(&mut self) {
        self.set_tokens(Tokens { access: String::new(), refresh: String::new(), expires_at: 0 });
        self.ended = true;
    }
}

/// The file is changed under a lock, and never while a request is on its way:
/// signing out must not wait for a silent server.
pub struct AccountFile {
    path: PathBuf,
    changing: Mutex<()>,
}

impl AccountFile {
    pub fn in_dir(data_dir: &Path) -> Self {
        Self { path: data_dir.join(FILE), changing: Mutex::default() }
    }

    fn lock(&self) -> MutexGuard<'_, ()> {
        self.changing.lock().unwrap_or_else(PoisonError::into_inner)
    }

    /// None when nobody signed in. A damaged file, or one from another server,
    /// counts as an ended sign-in, so the person is asked and never stuck.
    pub fn load(&self, server: &str) -> Option<SavedAccount> {
        if std::fs::symlink_metadata(&self.path).is_err() {
            return None;
        }
        let saved = private_file::read(&self.path, MAX_BYTES).and_then(|bytes| serde_json::from_slice::<SavedAccount>(&bytes).ok());
        let ended = SavedAccount { ended: true, ..SavedAccount::default() };
        Some(saved.filter(|saved| saved.server == server && (saved.ended || !saved.refresh_token.is_empty())).unwrap_or(ended))
    }

    /// A new sign-in.
    pub fn save(&self, saved: &SavedAccount) -> bool {
        let _changing = self.lock();
        self.write(saved)
    }

    /// Saves what the server answered, unless the person signed out or signed
    /// in anew while it was on its way.
    pub fn update(&self, refresh_token_before: &str, saved: &SavedAccount) -> bool {
        let _changing = self.lock();
        self.load(&saved.server).is_some_and(|now| now.refresh_token == refresh_token_before) && self.write(saved)
    }

    /// Removes the sign-in and hands it over, to tell the server about it.
    pub fn take(&self, server: &str) -> Option<SavedAccount> {
        let _changing = self.lock();
        let saved = self.load(server);
        let _ = std::fs::remove_file(&self.path);
        saved
    }

    fn write(&self, saved: &SavedAccount) -> bool {
        serde_json::to_vec(saved).is_ok_and(|bytes| private_file::write(&self.path, &bytes).is_ok())
    }
}
