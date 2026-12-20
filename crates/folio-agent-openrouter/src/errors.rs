use folio_agent_protocol::SetupKind;
use serde_json::Value;

const MAX_MESSAGE_CHARS: usize = 200;

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum ApiError {
    Status { code: u16, message: String },
    Offline,
    Timeout,
    Broken(String),
}

fn hide_keys(text: &str) -> String {
    let words = text.split(' ').map(|word| if word.contains("sk-") { "[hidden]" } else { word });
    words.collect::<Vec<_>>().join(" ")
}

fn short_message(body: &str) -> String {
    let parsed: Value = serde_json::from_str(body).unwrap_or(Value::Null);
    let message = parsed["error"]["message"].as_str().or(parsed["message"].as_str()).unwrap_or("");
    let message = hide_keys(message.trim());
    if message.is_empty() || message.starts_with('<') {
        return String::new();
    }
    message.chars().take(MAX_MESSAGE_CHARS).collect()
}

impl ApiError {
    pub fn from_status(code: u16, body: &str) -> Self {
        ApiError::Status { code, message: short_message(body) }
    }

    pub fn friendly(&self) -> String {
        match self {
            ApiError::Offline => "Folio Note could not reach OpenRouter. Check your internet connection, then try again.".into(),
            ApiError::Timeout => "OpenRouter took too long to answer. Try again in a moment.".into(),
            ApiError::Broken(message) => format!("OpenRouter sent something Folio Note could not read. {message}").trim().to_string(),
            ApiError::Status { code, message } => status_text(*code, message),
        }
    }

    pub fn retryable(&self) -> bool {
        match self {
            ApiError::Offline | ApiError::Timeout => true,
            ApiError::Broken(_) => false,
            ApiError::Status { code, .. } => matches!(code, 408 | 429 | 500 | 502 | 503 | 504 | 529),
        }
    }

    pub fn setup_kind(&self) -> Option<SetupKind> {
        match self {
            ApiError::Status { code: 401, .. } => Some(SetupKind::SignIn),
            ApiError::Status { code: 402, .. } => Some(SetupKind::Account),
            _ => None,
        }
    }
}

fn status_text(code: u16, message: &str) -> String {
    let lower = message.to_ascii_lowercase();
    if lower.contains("tool use") || lower.contains("support tool") {
        return "This model cannot use tools, so it cannot work with your notes. Pick another model in the model menu.".into();
    }
    match code {
        401 | 403 => "OpenRouter did not accept your API key. Check it in Settings → Agents, or make a new key at openrouter.ai/keys.".into(),
        402 => "Your OpenRouter account is out of credits. Add credits at openrouter.ai/credits, then try again.".into(),
        429 => "Too many requests right now. Wait a moment, then try again.".into(),
        408 | 502 | 503 | 504 | 529 => "The model's provider is busy or down. Try again, or pick another model.".into(),
        _ if !message.is_empty() => format!("OpenRouter said: {message}"),
        _ => format!("OpenRouter answered with error {code}. Try again in a moment."),
    }
}
