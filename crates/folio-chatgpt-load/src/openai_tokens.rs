//! The token side of the stand-in: codes, renewals and sign-outs.
use crate::checks::mark;
use crate::openai::{FakeOpenAi, ISSUER, Person, now, owner};
use crate::signing;
use crate::wire::form_value;
use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use ring::digest::{SHA256, digest};
use serde_json::json;

const PLAN: &str = "chatgpt.tokens.use.direct";

impl FakeOpenAi {
    pub fn exchange(&self, form: &str) -> (u16, String) {
        let mut book = self.book();
        let Some(grant) = book.grants.remove(&form_value(form, "code")) else { return refused("invalid_grant") };
        let proof = URL_SAFE_NO_PAD.encode(digest(&SHA256, form_value(form, "code_verifier").as_bytes()));
        if proof != grant.challenge || form_value(form, "client_id") != grant.client_id || form_value(form, "redirect_uri") != grant.redirect_uri {
            book.problems.push(format!("user {} sent a wrong token request", grant.user));
            return refused("invalid_grant");
        }
        let user = grant.user;
        let claims = json!({ "iss": ISSUER, "aud": grant.client_id, "sub": format!("person-{user}"), "email": format!("{}@example.com", mark(user)), "nonce": grant.nonce, "iat": now(), "exp": now() + 600 });
        let mut answer = new_tokens(book.people.entry(user).or_default(), user);
        answer["id_token"] = json!(signing::sign(&claims));
        if !grant.allowed {
            answer["scope"] = json!("openid profile email");
        }
        (200, answer.to_string())
    }

    pub fn refresh(&self, form: &str) -> (u16, String) {
        let token = form_value(form, "refresh_token");
        let user = owner(&token);
        let mut book = self.book();
        let person = book.people.entry(user).or_default();
        if person.revoked {
            return refused("invalid_grant");
        }
        if person.refresh != token || form_value(form, "client_id") != format!("oaiapp_{user}") {
            book.problems.push(format!("user {user} used an old refresh token"));
            return refused("refresh_token_reused");
        }
        person.renewals += 1;
        (200, new_tokens(person, user).to_string())
    }

    pub fn revoke(&self, form: &str) -> (u16, String) {
        let token = form_value(form, "token");
        let mut book = self.book();
        let person = book.people.entry(owner(&token)).or_default();
        if person.refresh == token {
            let access = std::mem::take(&mut person.access);
            person.signed_out.insert(access);
            person.refresh.clear();
        }
        (200, String::new())
    }
}

fn refused(code: &str) -> (u16, String) {
    (400, json!({ "error": code }).to_string())
}

fn new_tokens(person: &mut Person, user: usize) -> serde_json::Value {
    person.round += 1;
    person.revoked = false;
    (person.access, person.refresh) = (format!("access-{user}-{}", person.round), format!("refresh-{user}-{}", person.round));
    json!({ "access_token": person.access, "refresh_token": person.refresh, "token_type": "Bearer", "expires_in": 3600, "scope": format!("openid profile email offline_access resource.invoke {PLAN}") })
}
