use crate::account_file::SavedAccount;
use crate::server::{Server, ServerError, now_seconds};

/// Refresh a little early, so a token does not run out on its way.
const EARLY_SECONDS: u64 = 60;

/// Makes one request with a token that works: an old one is swapped first, and
/// one the server refuses is swapped once (this computer's clock may be wrong).
///
/// `keep` stores the new tokens, given the refresh token they replace.
pub fn with_live_token<T>(server: &Server, saved: &mut SavedAccount, keep: impl Fn(&str, &SavedAccount) -> bool, request: impl Fn(&str) -> Result<T, ServerError>) -> Result<T, ServerError> {
    let old = saved.expires_at <= now_seconds() + EARLY_SECONDS;
    if !old {
        match request(&saved.access_token) {
            Err(ServerError::BadToken) => {}
            answer => return answer,
        }
    }
    // The new tokens are stored before they are used: the old ones stop
    // working as soon as the new ones are.
    let before = saved.refresh_token.clone();
    saved.set_tokens(server.refresh(&before)?);
    if !keep(&before, saved) {
        return Err(ServerError::Unreachable);
    }
    request(&saved.access_token)
}
