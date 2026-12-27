use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use ring::signature::{RSA_PKCS1_2048_8192_SHA256, RsaPublicKeyComponents};
use serde_json::Value;

/// How wrong this computer's clock may be, in seconds.
const LEEWAY: u64 = 60;
const MAX_EMAIL_CHARS: usize = 200;

/// What this sign-in expects to find in the token.
pub struct Expected<'a> {
    pub issuer: &'a str,
    pub client_id: &'a str,
    pub nonce: &'a str,
    pub now: u64,
}

#[derive(Debug, PartialEq, Eq)]
pub struct Identity {
    pub subject: String,
    pub email: String,
}

fn decode(part: &str) -> Option<Vec<u8>> {
    URL_SAFE_NO_PAD.decode(part).ok()
}

fn decode_json(part: &str) -> Option<Value> {
    serde_json::from_slice(&decode(part)?).ok()
}

/// Who signed in, or None when OpenAI did not make this token for this sign-in.
pub fn check(token: &str, keys: &str, expected: &Expected) -> Option<Identity> {
    let (signed, signature) = token.rsplit_once('.')?;
    let (header, claims) = signed.split_once('.')?;
    if !is_signed_by_openai(&decode_json(header)?, signed, &decode(signature)?, keys) {
        return None;
    }
    identity(&decode_json(claims)?, expected)
}

/// RS256 only, with the one key that the header names. The keys come from
/// OpenAI's fixed address, never from the token.
fn is_signed_by_openai(header: &Value, signed: &str, signature: &[u8], keys: &str) -> bool {
    let keys: Value = serde_json::from_str(keys).unwrap_or(Value::Null);
    let Some(name) = header["kid"].as_str().filter(|name| !name.is_empty()) else { return false };
    let named: Vec<&Value> = keys["keys"].as_array().into_iter().flatten().filter(|key| key["kid"] == name).collect();
    let [key] = named[..] else { return false };
    let is_or_missing = |field: &str, wanted: &str| key[field].is_null() || key[field] == wanted;
    if header["alg"] != "RS256" || key["kty"] != "RSA" || !is_or_missing("alg", "RS256") || !is_or_missing("use", "sig") {
        return false;
    }
    let part = |field: &str| key[field].as_str().and_then(decode);
    let (Some(n), Some(e)) = (part("n"), part("e")) else { return false };
    RsaPublicKeyComponents { n, e }.verify(&RSA_PKCS1_2048_8192_SHA256, signed.as_bytes(), signature).is_ok()
}

fn identity(claims: &Value, expected: &Expected) -> Option<Identity> {
    let for_us = match &claims["aud"] {
        Value::Array(list) => list.len() == 1 && list[0] == expected.client_id,
        single => single == expected.client_id,
    };
    let in_time = claims["exp"].as_u64().is_some_and(|end| end + LEEWAY > expected.now) && claims["iat"].is_u64();
    let right = claims["iss"] == expected.issuer && claims["nonce"] == expected.nonce && for_us && in_time;
    let subject = claims["sub"].as_str().filter(|subject| !subject.trim().is_empty())?;
    let email = claims["email"].as_str().unwrap_or_default();
    right.then(|| Identity { subject: subject.to_string(), email: email.chars().filter(|c| !c.is_control()).take(MAX_EMAIL_CHARS).collect() })
}
