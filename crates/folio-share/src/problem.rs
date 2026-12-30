use serde::Serialize;

/// Why sharing or opening did not work. The page turns it into words.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Problem {
    /// This build has no addresses.
    Unavailable,
    SignedOut,
    SignInEnded,
    Offline,
    Cancelled,
    /// Something is being sent or saved already.
    Busy,

    // This computer.
    PageGone,
    PageTooLarge,
    /// Lists in lists in lists: more than the server takes.
    PageTooDeep,
    FilesTooLarge,
    TooManyFiles,
    FileUnreadable,
    NotSaved,
    FolderEmpty,
    TooManyItems,
    /// The files of a folder are too large together.
    FolderTooLarge,

    // The server's words.
    InvalidFile,
    InvalidDocument,
    InvalidDays,
    FileMissing,
    StorageFull,
    TooLarge,
    TooManyShares,
    NotFound,
    /// The link belongs to another account than the one signed in now.
    OtherAccount,
    NotAllowed,
    TooFast,
    /// The shared notes are away for a moment (503). The link is still on.
    TryLater,
    ServerError,

    // Opening a shared page.
    BadLink,
    NotFolio,
    NewerFormat,
    Damaged,
}

impl Problem {
    /// From the `error` word of an answer, or its status when the word is new.
    pub fn from_server(status: u16, word: &str) -> Self {
        match word {
            "invalid_file" => Self::InvalidFile,
            "invalid_document" => Self::InvalidDocument,
            "invalid_days" => Self::InvalidDays,
            "file_missing" => Self::FileMissing,
            "storage_full" => Self::StorageFull,
            "too_large" => Self::TooLarge,
            "too_many_shares" => Self::TooManyShares,
            "not_found" => Self::NotFound,
            "unavailable" => Self::TryLater,
            _ => match status {
                403 => Self::NotAllowed,
                413 => Self::TooLarge,
                429 => Self::TooFast,
                503 => Self::TryLater,
                _ => Self::ServerError,
            },
        }
    }
}

#[cfg(test)]
mod tests {
    use super::Problem;

    #[test]
    fn a_server_that_is_away_is_never_a_link_that_is_off() {
        assert_eq!(Problem::from_server(503, "unavailable"), Problem::TryLater);
        assert_eq!(Problem::from_server(503, ""), Problem::TryLater);
        assert_eq!(Problem::from_server(500, "server_error"), Problem::ServerError);
        assert_eq!(Problem::from_server(404, "not_found"), Problem::NotFound);
        assert_eq!(Problem::from_server(404, ""), Problem::ServerError, "a page of some proxy turned a link off");
    }
}
