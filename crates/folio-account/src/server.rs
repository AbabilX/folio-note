use crate::config::Config;
use crate::picture;
use serde::Deserialize;
use serde::de::DeserializeOwned;
use std::io::Read;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

const CONNECT_WAIT: Duration = Duration::from_secs(10);
const ANSWER_WAIT: Duration = Duration::from_secs(20);
const MAX_ANSWER_BYTES: u64 = 64 * 1024;
const MAX_TEXT_CHARS: usize = 200;

/// New tokens. Not `Debug`, so they cannot be printed by mistake.
pub struct Tokens {
    pub access: String,
    pub refresh: String,
    pub expires_at: u64,
}

pub struct Person {
    pub name: String,
    pub username: String,
    pub picture_url: String,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ServerError {
    /// The server says this sign-in is over (`invalid_grant`).
    Ended,
    /// This access token does not work. A refresh may help.
    BadToken,
    /// Everything else: no internet, a busy server, an answer nobody knows.
    Unreachable,
}

/// The AbabilX server. These five requests are all that the sign-in makes.
pub struct Server {
    config: Config,
    agent: ureq::Agent,
}

#[derive(Deserialize)]
struct TokenAnswer {
    access_token: String,
    refresh_token: String,
    expires_in: u64,
}

#[derive(Deserialize)]
struct ErrorAnswer {
    error: String,
}

#[derive(Deserialize)]
struct MeAnswer {
    data: MeData,
}

#[derive(Deserialize)]
struct MeData {
    name: String,
    username: Option<String>,
    avatar_url: Option<String>,
}

pub fn now_seconds() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|time| time.as_secs()).unwrap_or(0)
}

/// Names the computer's system, which the account's device list shows.
fn user_agent(version: &str) -> String {
    let system = if cfg!(target_os = "macos") { "Macintosh" } else if cfg!(windows) { "Windows" } else { "Linux" };
    format!("FolioNote/{version} ({system})")
}

fn read_json<T: DeserializeOwned>(response: ureq::Response) -> Option<T> {
    serde_json::from_reader(response.into_reader().take(MAX_ANSWER_BYTES)).ok()
}

fn tidy(text: String) -> String {
    text.chars().filter(|letter| !letter.is_control()).take(MAX_TEXT_CHARS).collect()
}

impl Server {
    pub fn new(config: Config, version: &str) -> Self {
        // No redirects: a token must never follow one to another address.
        let agent = ureq::AgentBuilder::new().timeout_connect(CONNECT_WAIT).timeout(ANSWER_WAIT).redirects(0).user_agent(&user_agent(version)).build();
        Self { config, agent }
    }

    pub fn config(&self) -> &Config {
        &self.config
    }

    pub fn exchange(&self, code: &str, verifier: &str, redirect_uri: &str) -> Result<Tokens, ServerError> {
        self.tokens(&[("grant_type", "authorization_code"), ("code", code), ("code_verifier", verifier), ("redirect_uri", redirect_uri)])
    }

    pub fn refresh(&self, refresh_token: &str) -> Result<Tokens, ServerError> {
        self.tokens(&[("grant_type", "refresh_token"), ("refresh_token", refresh_token)])
    }

    fn tokens(&self, fields: &[(&str, &str)]) -> Result<Tokens, ServerError> {
        let mut form = vec![("client_id", self.config.client_id.as_str())];
        form.extend_from_slice(fields);
        let answer: TokenAnswer = match self.agent.post(&format!("{}/auth/oauth/token", self.config.api)).send_form(&form) {
            Ok(response) if response.status() == 200 => read_json(response).ok_or(ServerError::Unreachable)?,
            Err(ureq::Error::Status(400, response)) => {
                let over = read_json::<ErrorAnswer>(response).is_some_and(|answer| answer.error == "invalid_grant");
                return Err(if over { ServerError::Ended } else { ServerError::Unreachable });
            }
            _ => return Err(ServerError::Unreachable),
        };
        if answer.access_token.is_empty() || answer.refresh_token.is_empty() {
            return Err(ServerError::Unreachable);
        }
        Ok(Tokens { access: answer.access_token, refresh: answer.refresh_token, expires_at: now_seconds().saturating_add(answer.expires_in) })
    }

    pub fn me(&self, access_token: &str) -> Result<Person, ServerError> {
        let request = self.agent.get(&format!("{}/folio/v1/me", self.config.api)).set("Authorization", &format!("Bearer {access_token}"));
        match request.call() {
            Ok(response) if response.status() == 200 => {
                let me = read_json::<MeAnswer>(response).ok_or(ServerError::Unreachable)?.data;
                Ok(Person { name: tidy(me.name), username: tidy(me.username.unwrap_or_default()), picture_url: me.avatar_url.unwrap_or_default() })
            }
            Err(ureq::Error::Status(401, _)) => Err(ServerError::BadToken),
            _ => Err(ServerError::Unreachable),
        }
    }

    pub fn sign_out(&self, access_token: &str) -> Result<(), ServerError> {
        let request = self.agent.post(&format!("{}/folio/v1/sign-out", self.config.api)).set("Authorization", &format!("Bearer {access_token}"));
        match request.call() {
            Ok(response) if response.status() == 200 => Ok(()),
            Err(ureq::Error::Status(401, _)) => Err(ServerError::BadToken),
            _ => Err(ServerError::Unreachable),
        }
    }

    /// The picture's bytes. The request carries no token.
    pub fn picture(&self, address: &str) -> Option<Vec<u8>> {
        if !self.config.is_picture_address(address) {
            return None;
        }
        let response = self.agent.get(address).call().ok().filter(|response| response.status() == 200)?;
        let mut bytes = Vec::new();
        response.into_reader().take(picture::MAX_BYTES + 1).read_to_end(&mut bytes).ok()?;
        (bytes.len() as u64 <= picture::MAX_BYTES).then_some(bytes)
    }
}
