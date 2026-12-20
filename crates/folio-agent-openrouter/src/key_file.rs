use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};

pub const OPENROUTER_FILE: &str = "openrouter.json";
const MAX_KEY_CHARS: usize = 512;

#[derive(Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct SavedSettings {
    #[serde(default)]
    pub api_key: String,
    #[serde(default)]
    pub model: String,
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize)]
pub struct KeyStatus {
    pub set: bool,
    pub last4: String,
    pub model: String,
}

pub struct KeyFile {
    path: PathBuf,
}

pub fn check_key_text(key: &str) -> Result<(), String> {
    let fine = !key.is_empty() && key.len() <= MAX_KEY_CHARS && key.chars().all(|c| c.is_ascii_graphic());
    if fine { Ok(()) } else { Err("Paste the OpenRouter key on one line, without spaces".into()) }
}

pub fn last_four(key: &str) -> String {
    if key.len() < 8 || !key.is_ascii() {
        return String::new();
    }
    key[key.len() - 4..].to_string()
}

impl KeyFile {
    pub fn in_data_dir(data_dir: &Path) -> Self {
        Self { path: data_dir.join(OPENROUTER_FILE) }
    }

    pub fn path(&self) -> PathBuf {
        self.path.clone()
    }

    pub fn load(&self) -> SavedSettings {
        let text = std::fs::read_to_string(&self.path).unwrap_or_default();
        serde_json::from_str(&text).unwrap_or_default()
    }

    pub fn status(&self) -> KeyStatus {
        let saved = self.load();
        KeyStatus { set: !saved.api_key.is_empty(), last4: last_four(&saved.api_key), model: saved.model }
    }

    pub fn save_key(&self, key: &str) -> Result<KeyStatus, String> {
        let key = key.trim();
        check_key_text(key)?;
        let mut saved = self.load();
        saved.api_key = key.to_string();
        self.write(&saved)?;
        Ok(self.status())
    }

    pub fn save_model(&self, model: &str) -> Result<KeyStatus, String> {
        let model = model.trim();
        let fine = model.len() <= 200 && model.chars().all(|c| c.is_ascii_graphic());
        if !fine {
            return Err("That model name is not valid".into());
        }
        let mut saved = self.load();
        saved.model = model.to_string();
        self.write(&saved)?;
        Ok(self.status())
    }

    pub fn clear_key(&self) -> Result<KeyStatus, String> {
        let mut saved = self.load();
        saved.api_key.clear();
        self.write(&saved)?;
        Ok(self.status())
    }

    fn write(&self, saved: &SavedSettings) -> Result<(), String> {
        let text = serde_json::to_string_pretty(saved).map_err(|error| error.to_string())?;
        if let Some(dir) = self.path.parent() {
            std::fs::create_dir_all(dir).map_err(|_| "Folio Note could not create its data folder".to_string())?;
        }
        let partial = self.path.with_extension("json.partial");
        write_owner_only(&partial, &text).map_err(|_| "Folio Note could not save the OpenRouter settings".to_string())?;
        std::fs::rename(&partial, &self.path).map_err(|_| "Folio Note could not save the OpenRouter settings".to_string())
    }
}

#[cfg(unix)]
fn write_owner_only(path: &Path, text: &str) -> std::io::Result<()> {
    use std::io::Write;
    use std::os::unix::fs::{OpenOptionsExt, PermissionsExt};
    let _ = std::fs::remove_file(path);
    let mut file = std::fs::OpenOptions::new().write(true).create_new(true).mode(0o600).open(path)?;
    file.write_all(text.as_bytes())?;
    file.sync_all()?;
    std::fs::set_permissions(path, std::fs::Permissions::from_mode(0o600))
}

#[cfg(not(unix))]
fn write_owner_only(path: &Path, text: &str) -> std::io::Result<()> {
    std::fs::write(path, text)
}
