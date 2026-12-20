use super::shortcut_rules::{DEFAULT_COMBO, to_accelerator};
use serde::{Deserialize, Serialize};
use std::path::Path;

pub const SETTINGS_FILE: &str = "quick-capture.json";

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CaptureSettings {
    pub enabled: bool,
    pub shortcut: String,
}

impl Default for CaptureSettings {
    fn default() -> Self {
        Self { enabled: true, shortcut: DEFAULT_COMBO.to_string() }
    }
}

pub fn load_settings(file: &Path, mac: bool) -> CaptureSettings {
    let saved: Option<CaptureSettings> = std::fs::read_to_string(file).ok().and_then(|text| serde_json::from_str(&text).ok());
    match saved {
        Some(settings) if to_accelerator(&settings.shortcut, mac).is_ok() => settings,
        Some(settings) => CaptureSettings { shortcut: DEFAULT_COMBO.to_string(), ..settings },
        None => CaptureSettings::default(),
    }
}

pub fn save_settings(file: &Path, settings: &CaptureSettings) -> Result<(), String> {
    let text = serde_json::to_string(settings).map_err(|error| error.to_string())?;
    std::fs::write(file, text).map_err(|error| format!("could not save the quick capture settings: {error}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_file(name: &str) -> std::path::PathBuf {
        let dir = std::env::temp_dir().join(format!("folio-capture-{name}-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        dir.join(SETTINGS_FILE)
    }

    #[test]
    fn no_file_means_on_with_the_default_shortcut() {
        let settings = load_settings(&temp_file("none"), true);
        assert_eq!(settings, CaptureSettings { enabled: true, shortcut: "Mod+Shift+Space".to_string() });
    }

    #[test]
    fn saved_settings_come_back() {
        let file = temp_file("round");
        let settings = CaptureSettings { enabled: false, shortcut: "Mod+Alt+K".to_string() };
        save_settings(&file, &settings).unwrap();
        assert_eq!(load_settings(&file, true), settings);
    }

    #[test]
    fn a_broken_file_falls_back_to_the_defaults() {
        let file = temp_file("broken");
        std::fs::write(&file, "{{{").unwrap();
        assert_eq!(load_settings(&file, true), CaptureSettings::default());
    }

    #[test]
    fn a_bad_saved_shortcut_is_replaced_but_off_stays_off() {
        let file = temp_file("bad");
        save_settings(&file, &CaptureSettings { enabled: false, shortcut: "Mod+C".to_string() }).unwrap();
        assert_eq!(load_settings(&file, true), CaptureSettings { enabled: false, shortcut: DEFAULT_COMBO.to_string() });
    }
}
