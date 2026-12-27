use folio_agent_chatgpt::Trouble;

fn status(code: u16, body: &str) -> Trouble {
    Trouble::from_answer(code, body, "req_1")
}

fn coded(code: u16, name: &str) -> Trouble {
    status(code, &format!(r#"{{"error":{{"code":"{name}","message":"secret server words"}}}}"#))
}

#[test]
fn every_known_problem_has_its_own_short_plain_message() {
    let cases = [
        (coded(429, "subscription_sharing_usage_limit_exceeded"), "usage limit", false),
        (coded(503, "subscription_sharing_usage_unavailable"), "right now", true),
        (coded(503, "subscription_sharing_user_unavailable"), "right now", true),
        (coded(403, "subscription_sharing_user_not_eligible"), "plan", false),
        (coded(403, "chatpass_v2_scope_not_authorized"), "allow", false),
        (coded(404, "model_not_found"), "another model", false),
        (coded(400, "subscription_sharing_unsupported_capability"), "another model", false),
        (coded(400, "context_length_exceeded"), "too long", false),
        (coded(429, "rate_limit_exceeded"), "Too many requests", true),
        (status(403, r#"{"detail":"region"}"#), "country", false),
        (status(503, "<html>"), "busy", true),
        (Trouble::Offline, "internet", true),
        (Trouble::Timeout, "too long to answer", true),
        (Trouble::SignedOut, "Sign in again", false),
    ];
    for (trouble, words, retryable) in cases {
        let error = trouble.told();
        assert!(error.text.contains(words), "{}", error.text);
        assert_eq!(error.retryable, retryable, "{}", error.text);
        // What the panel shows as it is: see friendly-error.ts.
        assert!(error.text.chars().count() <= 120 && !error.text.to_lowercase().contains("error"), "{}", error.text);
        assert!(!error.text.contains("secret server words"));
    }
}

#[test]
fn an_unknown_problem_keeps_its_code_and_request_for_support() {
    let text = coded(400, "brand_new_code").told().text;
    assert!(text.contains("400") && text.contains("brand_new_code") && text.contains("req_1"), "{text}");
    let odd = Trouble::from_answer(400, r#"{"error":{"code":"Bearer eyJhbGciOi.x"}}"#, "bad id <script>").told().text;
    assert!(!odd.contains("eyJ") && !odd.contains("script"), "{odd}");
}

#[test]
fn only_an_ended_sign_in_shows_the_sign_in_card() {
    let action = |trouble: Trouble| trouble.told().setup.and_then(|issue| issue.action);
    assert_eq!(action(Trouble::SignedOut).as_deref(), Some("sign_in"));
    // Here the person is signed in, and has to sign out first.
    assert_eq!(action(status(401, "")).as_deref(), Some("open_setup"));
    assert_eq!(action(coded(403, "chatpass_v2_scope_not_authorized")).as_deref(), Some("open_setup"));
}
