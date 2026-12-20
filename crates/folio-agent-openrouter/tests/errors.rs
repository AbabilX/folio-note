use folio_agent_openrouter::ApiError;
use folio_agent_protocol::SetupKind;

fn status(code: u16, body: &str) -> ApiError {
    ApiError::from_status(code, body)
}

#[test]
fn a_bad_key_says_so() {
    let error = status(401, r#"{"error":{"code":401,"message":"No auth credentials found"}}"#);
    assert!(error.friendly().contains("API key"), "{}", error.friendly());
    assert_eq!(error.setup_kind(), Some(SetupKind::SignIn));
    assert!(!error.retryable());
}

#[test]
fn no_credits_points_to_the_credits_page() {
    let error = status(402, r#"{"error":{"message":"Insufficient credits"}}"#);
    assert!(error.friendly().contains("credits"), "{}", error.friendly());
    assert_eq!(error.setup_kind(), Some(SetupKind::Account));
}

#[test]
fn rate_limits_and_busy_providers_are_retried() {
    assert!(status(429, "").retryable());
    assert!(status(429, "").friendly().contains("Too many requests"));
    assert!(status(502, "").retryable());
    assert!(status(503, "").retryable());
    assert!(!status(400, "").retryable());
}

#[test]
fn a_model_without_tools_is_explained() {
    let error = status(404, r#"{"error":{"message":"No endpoints found that support tool use."}}"#);
    assert!(error.friendly().contains("cannot use tools"), "{}", error.friendly());
}

#[test]
fn other_errors_show_the_short_message_from_openrouter() {
    let error = status(400, r#"{"error":{"message":"anthropic/xyz is not a valid model ID"}}"#);
    assert!(error.friendly().contains("not a valid model ID"), "{}", error.friendly());
}

#[test]
fn long_or_html_bodies_are_not_shown_raw() {
    let error = status(500, &format!("<html>{}</html>", "x".repeat(5000)));
    assert!(!error.friendly().contains("<html>"));
    assert!(error.friendly().len() < 300);
}

#[test]
fn offline_and_timeouts_are_plain_words() {
    assert!(ApiError::Offline.friendly().contains("internet"));
    assert!(ApiError::Offline.retryable());
    assert!(ApiError::Timeout.friendly().contains("too long"));
}

#[test]
fn the_key_is_never_in_a_message() {
    let body = r#"{"error":{"message":"bad key sk-or-v1-secret123456"}}"#;
    let error = status(400, body);
    assert!(!error.friendly().contains("secret123456"), "{}", error.friendly());
}
