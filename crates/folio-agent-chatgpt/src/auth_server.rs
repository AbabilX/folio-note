use crate::addresses::Addresses;
use crate::http::{quick_agent, read_ok, trouble_of};
use crate::trouble::Trouble;
use serde::Deserialize;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

pub const RESOURCE: &str = "https://api.openai.com/v1";
const MAX_ANSWER_BYTES: u64 = 256 * 1024;
const MAX_TOKEN_SECONDS: u64 = 24 * 60 * 60;
const REVOKE_WAITS: [u64; 2] = [1, 3];
/// Answers after which a refresh token, or the registration, is of no use.
const OVER: [&str; 7] =
    ["invalid_grant", "invalid_refresh_token", "token_expired", "refresh_token_expired", "refresh_token_invalidated", "refresh_token_reused", "invalid_client"];

/// New tokens. Not `Debug`, so they cannot be printed by mistake.
pub struct Tokens {
    pub access: String,
    /// Empty when OpenAI gave none.
    pub refresh: String,
    pub id_token: String,
    /// None when the answer did not name them: then nothing changed.
    pub scopes: Option<Vec<String>>,
    pub expires_at: u64,
}

#[derive(Deserialize)]
struct TokenAnswer {
    access_token: String,
    #[serde(default)]
    refresh_token: String,
    #[serde(default)]
    id_token: String,
    token_type: String,
    expires_in: u64,
    scope: Option<String>,
}

pub fn now_seconds() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|time| time.as_secs()).unwrap_or(0)
}

/// OpenAI's sign-in server.
pub struct AuthServer {
    addresses: Addresses,
    agent: ureq::Agent,
}

impl AuthServer {
    pub fn new(addresses: Addresses) -> Self {
        Self { addresses, agent: quick_agent() }
    }

    pub fn exchange(&self, client_id: &str, code: &str, verifier: &str, redirect_uri: &str) -> Result<Tokens, Trouble> {
        self.tokens(&[("grant_type", "authorization_code"), ("client_id", client_id), ("code", code), ("code_verifier", verifier), ("redirect_uri", redirect_uri), ("resource", RESOURCE)])
    }

    /// `SignedOut` when this session is over for good.
    pub fn refresh(&self, client_id: &str, refresh_token: &str) -> Result<Tokens, Trouble> {
        let form = [("grant_type", "refresh_token"), ("client_id", client_id), ("refresh_token", refresh_token), ("resource", RESOURCE)];
        let mut tokens = self.tokens(&form).map_err(|trouble| match &trouble {
            Trouble::Answer { code, .. } if OVER.contains(&code.as_str()) => Trouble::SignedOut,
            _ => trouble,
        })?;
        if tokens.refresh.is_empty() {
            tokens.refresh = refresh_token.to_string();
        }
        Ok(tokens)
    }

    fn tokens(&self, form: &[(&str, &str)]) -> Result<Tokens, Trouble> {
        let response = self.agent.post(&self.addresses.token).send_form(form).map_err(trouble_of)?;
        let answer: TokenAnswer = serde_json::from_str(&read_ok(response, MAX_ANSWER_BYTES)?).map_err(|_| Trouble::Broken)?;
        let usable = !answer.access_token.is_empty() && answer.access_token.chars().all(|c| c.is_ascii_graphic());
        if !usable || !answer.token_type.eq_ignore_ascii_case("bearer") {
            return Err(Trouble::Broken);
        }
        Ok(Tokens {
            access: answer.access_token,
            refresh: answer.refresh_token,
            id_token: answer.id_token,
            scopes: answer.scope.map(|scope| scope.split_whitespace().map(str::to_string).collect()),
            expires_at: now_seconds() + answer.expires_in.min(MAX_TOKEN_SECONDS),
        })
    }

    /// The public keys OpenAI signs its ID tokens with.
    pub fn keys(&self) -> Result<String, Trouble> {
        let response = self.agent.get(&self.addresses.keys).call().map_err(trouble_of)?;
        read_ok(response, MAX_ANSWER_BYTES)
    }

    /// Ends the session at OpenAI. True when OpenAI said so.
    pub fn revoke(&self, client_id: &str, refresh_token: &str) -> bool {
        let form = [("token", refresh_token), ("token_type_hint", "refresh_token"), ("client_id", client_id)];
        for wait in REVOKE_WAITS.map(Some).into_iter().chain([None]) {
            match self.agent.post(&self.addresses.revoke).send_form(&form) {
                Ok(response) => return response.status() == 200,
                Err(ureq::Error::Status(code, _)) if code < 500 => return false,
                Err(_) => {}
            }
            if let Some(seconds) = wait {
                std::thread::sleep(Duration::from_secs(seconds));
            }
        }
        false
    }
}
