use super::shortcut_rules::{DEFAULT_COMBO, to_accelerator};
use serde::{Deserialize, Serialize};
use std::path::Path;

pub const SETTINGS_FILE: &str = "quick-capture.json";

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CaptureSettings {
    pub enabled: bool,
    pub shortcut: String,
    #[serde(default)]
    pub space_id: Option<i64>,
    #[serde(default = "default_page_name")]
    pub page_name: String,
}

pub fn default_page_name() -> String {
    "Inbox".to_string()
}

pub fn clean_page_name(wanted: &str) -> String {
    let name: String = wanted.trim().chars().take(100).collect();
    if name.is_empty() { default_page_name() } else { name }
}

impl Default for CaptureSettings {
    fn default() -> Self {
        Self { enabled: true, shortcut: DEFAULT_COMBO.to_string(), space_id: None, page_name: default_page_name() }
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
        assert_eq!(settings, CaptureSettings { enabled: true, shortcut: "Mod+Shift+Space".to_string(), space_id: None, page_name: "Inbox".to_string() });
    }

    #[test]
    fn saved_settings_come_back() {
        let file = temp_file("round");
        let settings = CaptureSettings { enabled: false, shortcut: "Mod+Alt+K".to_string(), space_id: Some(3), page_name: "Jots".to_string() };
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
        save_settings(&file, &CaptureSettings { enabled: false, shortcut: "Mod+C".to_string(), ..CaptureSettings::default() }).unwrap();
        assert_eq!(load_settings(&file, true), CaptureSettings { enabled: false, shortcut: DEFAULT_COMBO.to_string(), ..CaptureSettings::default() });
    }

    #[test]
    fn an_old_file_without_a_target_still_loads() {
        let file = temp_file("old");
        std::fs::write(&file, r#"{"enabled":false,"shortcut":"Mod+Alt+K"}"#).unwrap();
        let settings = load_settings(&file, true);
        assert_eq!((settings.enabled, settings.space_id, settings.page_name.as_str()), (false, None, "Inbox"));
    }

    #[test]
    fn a_blank_page_name_becomes_inbox_and_a_long_one_is_cut() {
        assert_eq!(clean_page_name("   "), "Inbox");
        assert_eq!(clean_page_name("  Jots "), "Jots");
        assert_eq!(clean_page_name(&"x".repeat(300)).chars().count(), 100);
    }
}
