use serde::Serialize;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum AccountState {
    SignedOut,
    SignedIn,
    /// It was signed in, and the session was ended somewhere else.
    Ended,
}

/// All that the page gets to know. It never holds a token.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct AccountStatus {
    /// False in a build without the server's addresses: there is no sign-in.
    pub available: bool,
    pub state: AccountState,
    pub name: String,
    pub username: String,
    /// A `data:` address, so the page needs no network for it.
    pub picture: Option<String>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
pub struct SignedOut {
    /// False when the server could not be told: the device list there still
    /// shows this computer.
    pub reached_server: bool,
}

/// Why a sign-in did not work.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Problem {
    Unavailable,
    Cancelled,
    TooLate,
    NoBrowser,
    Refused,
    Unreachable,
    NotSaved,
}
