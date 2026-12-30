//! The limits of the server (`FOLIO_SHARE.md`, section 2).
const MB: u64 = 1024 * 1024;

pub const MAX_PACKED: u64 = 4 * MB;
pub const MAX_UNPACKED: u64 = 12 * MB;
pub const MAX_FILE: u64 = 25 * MB;
pub const MAX_ALL_FILES: u64 = 100 * MB;
pub const MAX_FILES: usize = 200;

/// A shared folder (section 4.1). The server does not know folders, so only
/// Folio holds these two.
pub const MAX_ITEMS: usize = 5;
pub const MAX_FOLDER_FILES: u64 = 25 * MB;

/// One question for upload addresses. They work for 10 minutes, so a slow
/// connection asks for a few at a time.
pub const FILES_A_CALL: usize = 50;
pub const BYTES_A_CALL: u64 = 25 * MB;
