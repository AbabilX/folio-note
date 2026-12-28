use crate::answer::{Reply, body, data, signed_data};
use crate::code::LINK_SITE;
use crate::meter::Meter;
use crate::problem::Problem;
use folio_account::{Account, ServerError, ShareAddresses};
use serde::Deserialize;
use serde::de::IgnoredAny;
use serde_json::json;
use std::collections::BTreeMap;
use std::io::Read;
use std::time::Duration;

const CONNECT_WAIT: Duration = Duration::from_secs(10);
/// How long one silence may last. A whole upload may take much longer.
const SILENCE: Duration = Duration::from_secs(60);

/// The server of shared pages, and the server of their files.
pub struct Api {
    pub addresses: ShareAddresses,
    agent: ureq::Agent,
}

#[derive(Deserialize)]
pub struct LinkAnswer {
    pub code: String,
    pub version: i64,
    pub updated_at: String,
    pub expires_at: String,
}

#[derive(Deserialize)]
pub struct UploadPlace {
    pub id: String,
    pub url: String,
    /// None when the server has this file for this link already.
    pub upload_url: Option<String>,
    #[serde(default)]
    pub headers: BTreeMap<String, String>,
}

#[derive(Deserialize)]
struct UploadAnswer {
    files: Vec<UploadPlace>,
}

#[derive(Deserialize)]
pub struct PublicAnswer {
    pub title: String,
    #[serde(default)]
    pub owner: String,
}

impl Api {
    pub fn new(addresses: ShareAddresses, version: &str) -> Self {
        // No redirects: neither a token nor a page may follow one elsewhere.
        let agent = ureq::AgentBuilder::new().timeout_connect(CONNECT_WAIT).timeout_read(SILENCE).timeout_write(SILENCE).redirects(0).user_agent(&format!("FolioNote/{version}")).build();
        Self { addresses, agent }
    }

    pub fn link(code: &str) -> String {
        format!("{LINK_SITE}/{code}")
    }

    /// Asks with the person's token, which only ever goes to this server.
    fn signed<T>(&self, account: &Account, method: &str, path: &str, ask: impl Fn(ureq::Request) -> Reply<T>) -> Result<T, Problem> {
        let address = format!("{}/folio/v1{path}", self.addresses.api);
        let answer = account.with_token(|token| ask(self.agent.request(method, &address).set("Authorization", &format!("Bearer {token}"))));
        match answer {
            Ok(answer) => answer,
            Err(ServerError::Ended) => Err(Problem::SignInEnded),
            Err(ServerError::BadToken) => Err(Problem::ServerError),
            Err(ServerError::Unreachable) => Err(Problem::Offline),
        }
    }

    pub fn ask_places(&self, account: &Account, code: Option<&str>, files: &serde_json::Value) -> Result<Vec<UploadPlace>, Problem> {
        let mut question = json!({ "files": files });
        if let Some(code) = code {
            question["code"] = json!(code);
        }
        let text = question.to_string();
        let answer: UploadAnswer = self.signed(account, "POST", "/uploads", |request| signed_data(request.set("Content-Type", "application/json").send_string(&text), None))?;
        Ok(answer.files)
    }

    /// Makes a link, or gives the one with this code its newest text.
    pub fn send_document(&self, account: &Account, code: Option<&str>, days: Option<u8>, packed: &[u8], meter: &Meter) -> Result<LinkAnswer, Problem> {
        let query = days.map(|days| format!("?days={days}")).unwrap_or_default();
        let (method, path) = match code {
            Some(code) => ("PUT", format!("/shares/{code}{query}")),
            None => ("POST", format!("/shares{query}")),
        };
        let before = meter.done();
        self.signed(account, method, &path, |request| {
            meter.set_done(before);
            let request = request.set("Content-Type", "application/json").set("Content-Encoding", "gzip").set("Content-Length", &packed.len().to_string());
            signed_data(request.send(meter.count(packed)), Some(meter))
        })
    }

    pub fn set_days(&self, account: &Account, code: &str, days: u8) -> Result<LinkAnswer, Problem> {
        let text = json!({ "days": days }).to_string();
        self.signed(account, "PATCH", &format!("/shares/{code}"), |request| signed_data(request.set("Content-Type", "application/json").send_string(&text), None))
    }

    pub fn turn_off(&self, account: &Account, code: &str) -> Result<(), Problem> {
        self.signed::<IgnoredAny>(account, "DELETE", &format!("/shares/{code}"), |request| signed_data(request.call(), None)).map(|_| ())
    }

    pub fn about(&self, code: &str) -> Result<PublicAnswer, Problem> {
        data(self.agent.get(&format!("{}/docs/v1/public/{code}", self.addresses.api)).call(), None)
    }

    pub fn content(&self, code: &str, meter: &Meter) -> Result<impl Read + use<>, Problem> {
        let request = self.agent.get(&format!("{}/docs/v1/public/{code}/content", self.addresses.api)).set("Accept-Encoding", "gzip");
        body(request.call(), Some(meter)).map(ureq::Response::into_reader)
    }

    /// A request to another server than the API. It carries no token.
    pub fn plain(&self, method: &str, address: &str) -> ureq::Request {
        self.agent.request(method, address)
    }

    /// Files are only fetched from, and only named at, `<cdn>/docs/<name>`.
    pub fn is_file_address(&self, address: &str) -> bool {
        let name = address.strip_prefix(&self.addresses.cdn).and_then(|rest| rest.strip_prefix("/docs/"));
        name.is_some_and(|name| {
            let is_plain = name.bytes().all(|byte| byte.is_ascii_alphanumeric() || matches!(byte, b'-' | b'_' | b'.'));
            is_plain && (1..=120).contains(&name.len()) && !name.contains("..") && !name.starts_with('.')
        })
    }

    /// Uploads go over https, or to this computer in tests.
    pub fn is_upload_address(&self, address: &str) -> bool {
        address.starts_with("https://") || (self.addresses.api.starts_with("http://") && address.starts_with(&format!("{}/", self.addresses.cdn)))
    }
}
