use folio_agent_openrouter::TurnError;
use folio_agent_protocol::{SetupIssue, SetupKind};
use serde_json::Value;

/// What the panel offers next to the message.
const SIGN_IN: &str = "sign_in";
/// Signed in, but it does not work: the way out is in the setup dialog.
const OPEN_SETUP: &str = "open_setup";
const MANAGE_USAGE: &str = "manage_usage";
const MAX_WORD_CHARS: usize = 64;

/// Everything that can go wrong between Folio Note and OpenAI.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Trouble {
    /// OpenAI answered with an error. `status` is 0 when it came in the stream.
    Answer { status: u16, code: String, param: String, request_id: String },
    Offline,
    Timeout,
    Broken,
    SignedOut,
    NotSaved,
}

/// Keeps a machine word and drops anything else, so no server text and no
/// token can get into a message.
fn machine_word(text: &str) -> String {
    let fine = text.len() <= MAX_WORD_CHARS && text.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || "_.[]".contains(c));
    if fine { text.to_string() } else { String::new() }
}

impl Trouble {
    pub fn from_answer(status: u16, body: &str, request_id: &str) -> Self {
        let body: Value = serde_json::from_str(body).unwrap_or(Value::Null);
        let error = &body["error"];
        let word = |value: &Value| machine_word(value.as_str().unwrap_or_default());
        // OAuth writes `"error": "code"`, the API writes `"error": {"code": …}`.
        let code = if error.is_string() { word(error) } else { word(&error["code"]) };
        Trouble::Answer { status, code, param: word(&error["param"]), request_id: machine_word(request_id) }
    }

    pub fn in_stream(code: &str) -> Self {
        Trouble::Answer { status: 0, code: machine_word(code), param: String::new(), request_id: String::new() }
    }

    pub fn from_reading(error: &std::io::Error) -> Self {
        match error.kind() {
            std::io::ErrorKind::TimedOut | std::io::ErrorKind::WouldBlock => Trouble::Timeout,
            _ => Trouble::Offline,
        }
    }

    pub fn is_refused_token(&self) -> bool {
        matches!(self, Trouble::Answer { status: 401, .. })
    }

    /// The model or the workspace may not have web search.
    pub fn is_about_tools(&self) -> bool {
        match self {
            Trouble::Answer { status: 400 | 403, code, param, .. } => param.starts_with("tools") || (param.is_empty() && code == "subscription_sharing_unsupported_capability"),
            _ => false,
        }
    }

    /// The model may answer when no summary of its thinking is asked for.
    pub fn is_about_summaries(&self) -> bool {
        self.is_about_thinking() && !self.is_about_level()
    }

    fn is_about_thinking(&self) -> bool {
        matches!(self, Trouble::Answer { status: 400, param, .. } if param.starts_with("reasoning"))
    }

    fn is_about_level(&self) -> bool {
        matches!(self, Trouble::Answer { param, .. } if param == "reasoning.effort")
    }

    /// The same in words for the person.
    pub fn told(&self) -> TurnError {
        match self {
            Trouble::Offline => later("Folio Note could not reach ChatGPT. Check your internet connection, then try again."),
            Trouble::Timeout => later("ChatGPT took too long to answer. Try again in a moment."),
            Trouble::Broken => TurnError::new("ChatGPT sent something Folio Note could not read. Try again in a moment."),
            Trouble::SignedOut => setup("You are not signed in to ChatGPT. Sign in again to go on.", SetupKind::SignIn, SIGN_IN),
            Trouble::NotSaved => TurnError::new("Folio Note could not save the ChatGPT sign-in on this computer. Is the disk full?"),
            Trouble::Answer { .. } if self.is_about_thinking() => TurnError::new("This model does not take that thinking level. Pick another level, or Default, in the model menu."),
            Trouble::Answer { status, code, request_id, .. } => answer(*status, code, request_id),
        }
    }
}

fn later(text: &str) -> TurnError {
    TurnError { retryable: true, ..TurnError::new(text) }
}

fn setup(text: &str, kind: SetupKind, action: &str) -> TurnError {
    let issue = SetupIssue { action: Some(action.into()), ..SetupIssue::new(kind, text) };
    TurnError { setup: Some(issue), ..TurnError::new(text) }
}

fn answer(status: u16, code: &str, request_id: &str) -> TurnError {
    match (status, code) {
        (_, "subscription_sharing_usage_limit_exceeded") => {
            setup("You reached a usage limit of your ChatGPT plan, or the limit you set for Folio Note.", SetupKind::Account, MANAGE_USAGE)
        }
        (_, "subscription_sharing_usage_unavailable" | "subscription_sharing_user_unavailable") => later("OpenAI cannot check your ChatGPT plan right now. Try again in a moment."),
        (_, "subscription_sharing_user_not_eligible") => TurnError::new("ChatGPT plan use is not available for your plan or workspace."),
        (_, "chatpass_v2_scope_not_authorized" | "chatpass_v2_invalid_authorization_context") => {
            setup("Folio Note may not use your ChatGPT plan. Sign out, sign in again and allow it.", SetupKind::SignIn, OPEN_SETUP)
        }
        (_, "subscription_sharing_unsupported_capability") => TurnError::new("This model cannot take that request. Pick another model, or send it without files."),
        (_, "model_not_found") | (404, _) => TurnError::new("This model is not available to you now. Pick another model in the model menu."),
        (_, "context_length_exceeded") => TurnError::new("This conversation is too long for the model. Use /compact or start a new thread."),
        (401, _) => setup("ChatGPT did not accept your sign-in. Sign out, then sign in again.", SetupKind::SignIn, OPEN_SETUP),
        (403, _) => TurnError::new("OpenAI did not allow this. ChatGPT plan use may not be available in your country."),
        (429, _) | (_, "rate_limit_exceeded") => later("Too many requests right now. Wait a moment, then try again."),
        (408 | 500..=599, _) | (_, "server_error") => later("ChatGPT is busy or down. Try again in a moment."),
        (_, "reply_cut_off") => TurnError::new("The answer from ChatGPT stopped halfway. Try again."),
        _ => {
            let details: Vec<String> = [status.to_string(), code.into(), request_id.into()].into_iter().filter(|part| !part.is_empty() && part != "0").collect();
            TurnError::new(format!("ChatGPT could not answer ({}).", details.join(", ")))
        }
    }
}
