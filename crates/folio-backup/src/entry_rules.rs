pub const DATABASE_ENTRY: &str = "folio.db";
pub const FILES_PREFIX: &str = "files/";
pub const MAX_DATABASE_BYTES: u64 = 2 * 1024 * 1024 * 1024;
pub const MAX_FILE_BYTES: u64 = 200 * 1024 * 1024;
pub const MAX_TOTAL_BYTES: u64 = 20 * 1024 * 1024 * 1024;
pub const MAX_ENTRIES: usize = 100_000;
const STORED_NAME_ID_LENGTH: usize = 64;

#[derive(Debug, PartialEq)]
pub enum EntryKind {
    Database,
    StoredFile,
}

pub fn is_stored_file_name(name: &str) -> bool {
    let Some((id, extension)) = name.split_once('.') else {
        return false;
    };
    let id_ok = id.len() == STORED_NAME_ID_LENGTH && id.bytes().all(|byte| matches!(byte, b'0'..=b'9' | b'a'..=b'f'));
    let extension_ok = (1..=8).contains(&extension.len()) && extension.bytes().all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit());
    id_ok && extension_ok
}

pub fn classify(name: &str) -> Option<EntryKind> {
    if name == DATABASE_ENTRY {
        return Some(EntryKind::Database);
    }
    let file_name = name.strip_prefix(FILES_PREFIX)?;
    is_stored_file_name(file_name).then_some(EntryKind::StoredFile)
}

pub fn size_limit(kind: &EntryKind) -> u64 {
    match kind {
        EntryKind::Database => MAX_DATABASE_BYTES,
        EntryKind::StoredFile => MAX_FILE_BYTES,
    }
}

#[cfg(test)]
mod tests {
    use super::{EntryKind, classify};

    fn stored(extension: &str) -> String {
        format!("files/{}.{extension}", "ab12".repeat(16))
    }

    #[test]
    fn knows_the_database_and_stored_files() {
        assert_eq!(classify("folio.db"), Some(EntryKind::Database));
        assert_eq!(classify(&stored("png")), Some(EntryKind::StoredFile));
    }

    #[test]
    fn never_takes_saved_keys_sign_ins_or_agent_secrets() {
        for name in ["account.key", "partial-account.key", "account-picture", "files/account.key", "openrouter.json", "files/openrouter.json", "chatgpt.json", "partial-chatgpt.json", "files/chatgpt.json", "agent-secrets/env.KEY", "agent-threads/work/x/openrouter-history.json"] {
            assert_eq!(classify(name), None, "{name}");
        }
    }

    #[test]
    fn refuses_zip_slip_and_anything_unexpected() {
        let id = "ab12".repeat(16);
        for name in [
            "../folio.db",
            "/etc/passwd",
            "files/../folio.db",
            &format!("files/../{id}.png"),
            &format!("files/sub/{id}.png"),
            &format!("files\\{id}.png"),
            &format!("../files/{id}.png"),
            &format!("{id}.png"),
            "files/",
            "folio.db/",
            "folio.db.bak",
            "notes.txt",
            "files/readme.txt",
            &format!("files/{id}.PNG"),
            &format!("files/{id}."),
            &format!("files/{id}.tar.gz"),
            &format!("files/{id}.png\0"),
        ] {
            assert_eq!(classify(name), None, "{name}");
        }
    }
}
