use crate::account_file::{AccountFile, SavedAccount};
use crate::auth_server::{AuthServer, now_seconds};
use crate::trouble::Trouble;
use std::sync::{Mutex, PoisonError};

/// Renew a little early, so a token does not run out on its way.
const EARLY_SECONDS: u64 = 120;

/// A refresh token works once. So all sessions wait here for one another, and
/// whoever waited finds the new token in the file.
static RENEWING: Mutex<()> = Mutex::new(());

/// An access token that should work. `refused` is one OpenAI just turned down.
pub fn live_token(server: &AuthServer, file: &AccountFile, refused: Option<&str>) -> Result<String, Trouble> {
    let usable = |account: &SavedAccount| account.expires_at > now_seconds() + EARLY_SECONDS && Some(account.access_token.as_str()) != refused;
    let account = file.signed_in().ok_or(Trouble::SignedOut)?;
    if usable(&account) {
        return Ok(account.access_token);
    }
    let _renewing = RENEWING.lock().unwrap_or_else(PoisonError::into_inner);
    let account = file.signed_in().ok_or(Trouble::SignedOut)?;
    if usable(&account) {
        return Ok(account.access_token);
    }
    renew(server, file, &account)
}

fn renew(server: &AuthServer, file: &AccountFile, account: &SavedAccount) -> Result<String, Trouble> {
    let before = &account.refresh_token;
    let tokens = match server.refresh(&account.client_id, before) {
        Ok(tokens) => tokens,
        Err(Trouble::SignedOut) => {
            file.change_account(before, SavedAccount::end).ok_or(Trouble::NotSaved)?;
            // Another copy of Folio Note may have renewed it a moment earlier.
            return file.signed_in().map(|account| account.access_token).ok_or(Trouble::SignedOut);
        }
        Err(trouble) => return Err(trouble),
    };
    let (access, refresh) = (tokens.access.clone(), tokens.refresh.clone());
    // Saved before it is used: the old refresh token is already dead.
    match file.change_account(before, |account| account.set_tokens(tokens)) {
        Some(true) if file.signed_in().is_some() => Ok(access),
        Some(true) => Err(Trouble::SignedOut),
        Some(false) => {
            server.revoke(&account.client_id, &refresh);
            Err(Trouble::SignedOut)
        }
        None => Err(Trouble::NotSaved),
    }
}
