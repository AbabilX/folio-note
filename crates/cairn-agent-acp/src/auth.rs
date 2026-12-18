use cairn_agent_protocol::AuthMethod;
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
        || ["auth_required", "authentication required", "not authenticated", "sign in", "log in"].iter().any(|hint| lower.contains(hint))
}

pub fn sign_in_message(agent: &str, methods: &[AuthMethod], reason: &str, hint: &str) -> String {
    let reason = reason.trim();
    let mut text = if reason.is_empty() { format!("{agent} needs you to sign in.") } else { format!("{agent}: {reason}") };
    if !methods.is_empty() {
        let names: Vec<&str> = methods.iter().map(|method| method.name.as_str()).collect();
        text.push_str(&format!("\nSign-in choices: {}.", names.join(", ")));
    }
    if !hint.is_empty() {
        text.push_str(&format!("\n{hint}"));
    }
    text
}
