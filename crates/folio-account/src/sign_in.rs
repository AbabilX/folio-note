use crate::answer::Answer;
use crate::answer_page::Page;
use crate::config::Config;
use crate::secrets::Secrets;
use crate::status::Problem;
use crate::way_back::{Browser, WayBack};
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::{Duration, Instant};
use url::Url;

const PATH: &str = "/oauth";
const TIME_LIMIT: Duration = Duration::from_secs(5 * 60);

/// A sign-in that waits for the browser, as the rest of the app sees it.
#[derive(Clone)]
pub struct Waiting {
    /// The page the browser was sent to.
    pub url: String,
    cancelled: Arc<AtomicBool>,
}

impl Waiting {
    pub fn new(url: String) -> Self {
        Self { url, cancelled: Arc::default() }
    }

    /// Set once the person cancelled.
    pub fn flag(&self) -> &AtomicBool {
        &self.cancelled
    }

    pub fn cancel(&self) {
        self.cancelled.store(true, Ordering::SeqCst);
    }

    pub fn is_cancelled(&self) -> bool {
        self.cancelled.load(Ordering::SeqCst)
    }

    pub fn is_same(&self, other: &Waiting) -> bool {
        Arc::ptr_eq(&self.cancelled, &other.cancelled)
    }
}

/// One sign-in, from the button to the code.
pub struct SignIn {
    pub secrets: Secrets,
    pub waiting: Waiting,
    way_back: WayBack,
}

impl SignIn {
    pub fn prepare(config: &Config) -> Option<Self> {
        let secrets = Secrets::new()?;
        let way_back = WayBack::open(PATH).ok()?;
        let url = authorize_url(config, &secrets, &way_back.redirect_uri())?;
        Some(Self { secrets, way_back, waiting: Waiting::new(url) })
    }

    pub fn redirect_uri(&self) -> String {
        self.way_back.redirect_uri()
    }

    pub fn wait_for_code(&self) -> Result<(String, Browser), Problem> {
        match self.way_back.wait(&self.secrets.state, Instant::now() + TIME_LIMIT, self.waiting.flag())? {
            (Answer::Code(returned), browser) => Ok((returned.code, browser)),
            (Answer::Declined(_), browser) => {
                browser.show(Page::Cancelled);
                Err(Problem::Cancelled)
            }
        }
    }
}

fn authorize_url(config: &Config, secrets: &Secrets, redirect_uri: &str) -> Option<String> {
    let challenge = secrets.challenge();
    let query = [
        ("response_type", "code"),
        ("client_id", config.client_id.as_str()),
        ("redirect_uri", redirect_uri),
        ("scope", "folio"),
        ("state", secrets.state.as_str()),
        ("code_challenge", challenge.as_str()),
        ("code_challenge_method", "S256"),
    ];
    Url::parse_with_params(&format!("{}/auth/oauth/authorize", config.site), query).ok().map(String::from)
}
