use crate::config::safe_address;

/// Where shared notes live. Fixed when the app is built, and enough to open a
/// link without any account.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ShareAddresses {
    pub api: String,
    /// The files of shared notes are under `<cdn>/docs/` and nowhere else.
    pub cdn: String,
}

impl ShareAddresses {
    /// None when this build has no addresses, or they are not safe to use.
    pub fn from_build() -> Option<Self> {
        Self::new(env!("FOLIO_ACCOUNT_API_URL"), env!("FOLIO_SHARE_CDN_URL"))
    }

    pub fn new(api: &str, cdn: &str) -> Option<Self> {
        Some(Self { api: safe_address(api)?, cdn: safe_address(cdn)? })
    }
}

#[cfg(test)]
mod tests {
    use super::ShareAddresses;

    #[test]
    fn both_addresses_must_be_there_and_safe() {
        assert!(ShareAddresses::new("https://api.example.com", "https://files.example.com/").is_some_and(|found| found.cdn == "https://files.example.com"));
        assert_eq!(ShareAddresses::new("https://api.example.com", ""), None);
        assert_eq!(ShareAddresses::new("", "https://files.example.com"), None);
        assert_eq!(ShareAddresses::new("https://api.example.com", "http://files.example.com"), None);
    }
}
