use folio_agent_protocol::AuthMethod;
use serde_json::Value;

pub fn parse_methods(methods: &Value) -> Vec<AuthMethod> {
    methods
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(|method| {
            let id = method["id"].as_str()?.to_string();
            Some(AuthMethod {
                name: method["name"].as_str().unwrap_or(&id).to_string(),
                description: method["description"].as_str().unwrap_or("").to_string(),
                id,
            })
        })
        .collect()
}

pub fn is_auth_error(code: i64, message: &str) -> bool {
    let lower = message.to_ascii_lowercase();
    code == -32000
        || [
            "auth_required",
            "authentication required",
            "not authenticated",
            "sign in",
            "log in",
            "gemini code assist for individuals",
        ]
        .iter()
        .any(|hint| lower.contains(hint))
}

pub fn friendly_error(message: &str) -> String {
    let trimmed = message.trim();
    let lower = trimmed.to_ascii_lowercase();
    if lower.contains("gemini code assist for individuals") {
        return "Personal Google accounts are no longer supported by Gemini CLI. Paste a Gemini API key below, or save GOOGLE_CLOUD_PROJECT for a Google Cloud / Enterprise account.".to_string();
    }
    if lower.contains("gemini_api_key") && (lower.contains("missing") || lower.contains("not set") || lower.contains("required")) {
        return "Save a Gemini API key below first, then try again.".to_string();
    }
    trimmed.to_string()
}

pub fn sign_in_message(agent: &str, methods: &[AuthMethod], reason: &str, hint: &str) -> String {
    let reason = friendly_error(reason);
    let mut text = if reason.is_empty() { format!("{agent} needs you to sign in.") } else { format!("{agent}: {reason}") };
    if !methods.is_empty() {
        let names: Vec<&str> = methods.iter().map(|method| method.name.as_str()).collect();
        text.push_str(&format!("\nSign-in choices: {}.", names.join(", ")));
    }
    if !hint.is_empty() && !reason.contains("GEMINI_API_KEY") && !reason.contains("Gemini API key") {
        text.push_str(&format!("\n{hint}"));
    }
    text
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rewrites_gemini_personal_account_rejection() {
        let raw = "This client is no longer supported for Gemini Code Assist for individuals. See https://antigravity.google";
        assert!(is_auth_error(-32603, raw));
        let clean = friendly_error(raw);
        assert!(clean.contains("Personal Google accounts are no longer supported"));
        assert!(clean.contains("GOOGLE_CLOUD_PROJECT"));
    }

    #[test]
    fn keeps_other_auth_errors_intact() {
        assert_eq!(friendly_error("  API key expired  "), "API key expired");
        assert!(friendly_error("GEMINI_API_KEY is not set").contains("Save a Gemini API key"));
    }
}
