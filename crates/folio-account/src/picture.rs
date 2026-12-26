use crate::private_file;
use base64::Engine;
use base64::engine::general_purpose::STANDARD;
use std::path::{Path, PathBuf};

const FILE: &str = "account-picture";
pub const MAX_BYTES: u64 = 2 * 1024 * 1024;

/// The account's picture, kept so it shows without the internet.
pub struct Picture {
    path: PathBuf,
}

/// The kind by its first bytes, whatever the server calls it. Only pictures
/// that cannot carry a script.
fn kind_of(bytes: &[u8]) -> Option<&'static str> {
    match bytes {
        [0x89, b'P', b'N', b'G', ..] => Some("image/png"),
        [0xff, 0xd8, 0xff, ..] => Some("image/jpeg"),
        [b'G', b'I', b'F', b'8', ..] => Some("image/gif"),
        [b'R', b'I', b'F', b'F', _, _, _, _, b'W', b'E', b'B', b'P', ..] => Some("image/webp"),
        _ => None,
    }
}

impl Picture {
    pub fn in_dir(data_dir: &Path) -> Self {
        Self { path: data_dir.join(FILE) }
    }

    pub fn exists(&self) -> bool {
        self.path.is_file()
    }

    pub fn save(&self, bytes: &[u8]) -> bool {
        kind_of(bytes).is_some() && private_file::write(&self.path, bytes).is_ok()
    }

    pub fn as_data_url(&self) -> Option<String> {
        let bytes = private_file::read(&self.path, MAX_BYTES)?;
        Some(format!("data:{};base64,{}", kind_of(&bytes)?, STANDARD.encode(&bytes)))
    }

    pub fn delete(&self) {
        let _ = std::fs::remove_file(&self.path);
    }
}
