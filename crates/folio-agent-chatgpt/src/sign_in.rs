use crate::account_file::{PLAN_SCOPE, Saved, SavedAccount};
use crate::addresses::Addresses;
use crate::auth_server::{AuthServer, RESOURCE, now_seconds};
use crate::id_token::{Expected, check};
use crate::status::Problem;
use crate::trouble::Trouble;
use folio_account::{Answer, Browser, Page, Returned, Secrets, Waiting, WayBack, random_text};
use std::time::{Duration, Instant};
use url::Url;

const APP_NAME: &str = "Folio Note";
const PATH: &str = "/auth/callback";
/// Asks OpenAI to register a new client. Never saved, never used for tokens.
const NEW_CLIENT: &str = "dynamic_agent_client";
const SCOPES: &str = "openid profile email offline_access resource.invoke chatgpt.tokens.use.direct";
/// OpenAI advises at least ten minutes.
const TIME_LIMIT: Duration = Duration::from_secs(10 * 60);

/// One sign-in, from the button to a checked account.
pub struct SignIn {
    pub waiting: Waiting,
    /// The account that has to come back. None for a new registration.
    known: Option<SavedAccount>,
    issuer: String,
    secrets: Secrets,
    nonce: String,
    way_back: WayBack,
}

impl SignIn {
    pub fn prepare(addresses: &Addresses, saved: Saved, another: bool) -> Option<Self> {
        let known = saved.account.filter(|account| !another && !account.client_id.is_empty());
        let (secrets, nonce) = (Secrets::new()?, random_text()?);
        let way_back = WayBack::open(PATH).ok()?;
        let challenge = secrets.challenge();
        let redirect_uri = way_back.redirect_uri();
        let mut query = vec![
            ("client_id", known.as_ref().map_or(NEW_CLIENT, |account| &account.client_id)),
            ("ext_agent_host_id", &saved.host_id),
            ("response_type", "code"),
            ("redirect_uri", &redirect_uri),
            ("scope", SCOPES),
            ("resource", RESOURCE),
            ("state", &secrets.state),
            ("nonce", &nonce),
            ("code_challenge", &challenge),
            ("code_challenge_method", "S256"),
        ];
        match &known {
            None => query.push(("agent_name_hint", APP_NAME)),
            Some(account) => {
                query.extend([("id_token_hint", account.id_token.as_str()), ("login_hint", &account.email)].into_iter().filter(|(_, value)| !value.is_empty()));
                if account.plan_declined {
                    query.push(("prompt", "consent"));
                }
            }
        }
        let url = Url::parse_with_params(&addresses.authorize, query).ok()?;
        Some(Self { waiting: Waiting::new(url.into()), known, issuer: addresses.issuer.clone(), secrets, nonce, way_back })
    }

    pub fn wait(&self) -> Result<(Returned, Browser), Problem> {
        let until = Instant::now() + TIME_LIMIT;
        match self.way_back.wait(&self.secrets.state, until, self.waiting.flag())? {
            (Answer::Code(returned), browser) => Ok((returned, browser)),
            (Answer::Declined(reason), browser) if reason == "access_denied" => {
                browser.show(Page::Cancelled);
                Err(Problem::Declined)
            }
            (Answer::Declined(_), browser) => {
                browser.show(Page::Failed);
                Err(Problem::Refused)
            }
        }
    }

    /// Swaps the code for tokens and checks everything about them.
    pub fn take_account(&self, server: &AuthServer, returned: &Returned) -> Result<SavedAccount, Problem> {
        let client_id = self.client_id(returned).ok_or(Problem::Refused)?;
        let tokens = server.exchange(&client_id, &returned.code, &self.secrets.verifier, &self.way_back.redirect_uri()).map_err(|trouble| match trouble {
            Trouble::Answer { status: 400..=499, .. } => Problem::Refused,
            _ => Problem::Unreachable,
        })?;
        let mut account = SavedAccount { issuer: self.issuer.clone(), client_id, id_token: tokens.id_token.clone(), ..SavedAccount::default() };
        account.set_tokens(tokens);
        self.check_identity(server, &mut account).inspect_err(|_| {
            server.revoke(&account.client_id, &account.refresh_token);
        })?;
        if !account.scopes.iter().any(|scope| scope == PLAN_SCOPE) {
            server.revoke(&account.client_id, &account.refresh_token);
            account.end();
            (account.ended, account.plan_declined) = (false, true);
        }
        Ok(account)
    }

    /// The registration this answer is for. None when something does not fit.
    fn client_id(&self, returned: &Returned) -> Option<String> {
        let issuer = returned.field("iss").ok()?;
        if issuer.is_some_and(|issuer| issuer != self.issuer) {
            return None;
        }
        let issued = returned.field("client_id").ok()?;
        match &self.known {
            Some(account) => issued.is_none_or(|issued| issued == account.client_id).then(|| account.client_id.clone()),
            None => {
                let fine = |id: &&str| !id.is_empty() && *id != NEW_CLIENT && id.len() <= 200 && id.chars().all(|c| c.is_ascii_graphic());
                issued.filter(fine).map(str::to_string)
            }
        }
    }

    fn check_identity(&self, server: &AuthServer, account: &mut SavedAccount) -> Result<(), Problem> {
        let keys = server.keys().map_err(|_| Problem::Unreachable)?;
        let expected = Expected { issuer: &self.issuer, client_id: &account.client_id, nonce: &self.nonce, now: now_seconds() };
        let identity = check(&account.id_token, &keys, &expected).ok_or(Problem::NotTrusted)?;
        if self.known.as_ref().is_some_and(|known| known.subject != identity.subject || known.issuer != self.issuer) {
            return Err(Problem::WrongAccount);
        }
        (account.subject, account.email) = (identity.subject, identity.email);
        Ok(())
    }
}
