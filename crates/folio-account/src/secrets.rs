use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use sha2::{Digest, Sha256};

/// The one-time secrets of one sign-in (PKCE and state). Not `Debug`, so they
/// cannot be printed by mistake.
pub struct Secrets {
    /// Proves at the token request that the same program asked for the code.
    pub verifier: String,
    /// Comes back with the code, so nobody else's answer is taken.
    pub state: String,
}

impl Secrets {
    pub fn new() -> Option<Self> {
        Some(Self { verifier: random_text()?, state: random_text()? })
    }

    pub fn challenge(&self) -> String {
        URL_SAFE_NO_PAD.encode(Sha256::digest(&self.verifier))
    }
}

/// 32 random bytes as 43 letters.
pub fn random_text() -> Option<String> {
    let mut bytes = [0u8; 32];
    getrandom::fill(&mut bytes).ok()?;
    Some(URL_SAFE_NO_PAD.encode(bytes))
}

#[cfg(test)]
mod tests {
    use super::Secrets;

    #[test]
    fn matches_the_example_in_the_standard() {
        let secrets = Secrets { verifier: "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk".into(), state: String::new() };
        assert_eq!(secrets.challenge(), "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
    }
}
