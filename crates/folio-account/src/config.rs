use url::{Host, Url};

/// Where the sign-in happens. Fixed when the app is built.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Config {
    /// The account site, where the browser goes.
    pub site: String,
    /// The API that knows the tokens.
    pub api: String,
    pub client_id: String,
}

impl Config {
    /// None when this build has no addresses, or they are not safe to use.
    pub fn from_build() -> Option<Self> {
        Self::new(env!("FOLIO_ACCOUNT_SITE_URL"), env!("FOLIO_ACCOUNT_API_URL"), env!("FOLIO_ACCOUNT_CLIENT_ID"))
    }

    pub fn new(site: &str, api: &str, client_id: &str) -> Option<Self> {
        if client_id.is_empty() {
            return None;
        }
        Some(Self { site: safe_address(site)?, api: safe_address(api)?, client_id: client_id.to_string() })
    }

    /// Pictures come over https, or from the test server itself.
    pub fn is_picture_address(&self, address: &str) -> bool {
        let https = Url::parse(address).is_ok_and(|url| url.scheme() == "https" && url.host().is_some());
        https || (self.api.starts_with("http://") && address.starts_with(&format!("{}/", self.api)))
    }
}

/// An https address, or http on this computer for tests. No path and no user.
pub(crate) fn safe_address(text: &str) -> Option<String> {
    let url = Url::parse(text).ok()?;
    let here = matches!(url.host(), Some(Host::Ipv4(ip)) if ip.is_loopback());
    let safe = url.scheme() == "https" || (url.scheme() == "http" && here);
    let plain = url.path() == "/" && url.query().is_none() && url.fragment().is_none() && url.username().is_empty() && url.password().is_none();
    (safe && plain && url.host().is_some()).then(|| url.as_str().trim_end_matches('/').to_string())
}

#[cfg(test)]
mod tests {
    use super::Config;

    #[test]
    fn takes_https_and_this_computer_only() {
        let made = |address: &str| Config::new(address, address, "id").map(|config| config.api);
        assert_eq!(made("https://api.example.com/").as_deref(), Some("https://api.example.com"));
        assert_eq!(made("http://127.0.0.1:8080").as_deref(), Some("http://127.0.0.1:8080"));
        for address in ["", "api.example.com", "http://api.example.com", "http://localhost.example.com", "ftp://x", "https://user@x.com", "https://x.com/path", "https://x.com/?a=1", "http://127.0.0.1.example.com"] {
            assert_eq!(made(address), None, "{address}");
        }
        assert_eq!(Config::new("https://a.com", "https://a.com", ""), None);
    }
}
