/// Where OpenAI's sign-in and API live. The app uses `openai()`; the tests put
/// their stand-in server here.
#[derive(Clone, Debug)]
pub struct Addresses {
    pub issuer: String,
    pub authorize: String,
    pub token: String,
    pub revoke: String,
    pub keys: String,
    pub api: String,
}

impl Addresses {
    pub fn openai() -> Self {
        Self {
            issuer: "https://auth.openai.com".into(),
            authorize: "https://auth.openai.com/api/accounts/authorize".into(),
            token: "https://auth.openai.com/api/accounts/oauth/token".into(),
            revoke: "https://auth.openai.com/api/accounts/oauth/revoke".into(),
            keys: "https://auth.openai.com/.well-known/jwks.json".into(),
            api: "https://api.openai.com/v1".into(),
        }
    }
}
