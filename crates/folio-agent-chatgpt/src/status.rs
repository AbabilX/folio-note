use serde::Serialize;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum SignInState {
    SignedOut,
    SignedIn,
    /// It was signed in, and OpenAI ended the session.
    Ended,
}

/// All that the page gets to know. It never holds a token.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct Status {
    pub state: SignInState,
    /// Also there when signed out: the account that was used last.
    pub email: String,
    pub model: String,
    /// True until the person has read, once, that their plan is used.
    pub show_welcome: bool,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
pub struct SignedOut {
    /// False when OpenAI could not be told that the session is over.
    pub reached_server: bool,
}

/// Why a sign-in did not work.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Problem {
    Cancelled,
    /// The person did not allow Folio Note to use their plan.
    Declined,
    TooLate,
    NoBrowser,
    Refused,
    /// Someone else signed in than the account that is saved here.
    WrongAccount,
    /// The ID token is not one that OpenAI made for this sign-in.
    NotTrusted,
    Unreachable,
    NotSaved,
}

impl From<folio_account::Problem> for Problem {
    fn from(problem: folio_account::Problem) -> Self {
        match problem {
            folio_account::Problem::Cancelled => Problem::Cancelled,
            folio_account::Problem::TooLate => Problem::TooLate,
            folio_account::Problem::NoBrowser => Problem::NoBrowser,
            folio_account::Problem::Refused => Problem::Refused,
            folio_account::Problem::NotSaved => Problem::NotSaved,
            folio_account::Problem::Unavailable | folio_account::Problem::Unreachable => Problem::Unreachable,
        }
    }
}
