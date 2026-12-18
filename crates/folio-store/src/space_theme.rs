use super::{Result, Space, Store, db_err};
use rusqlite::params;
use serde::Deserialize;

const MODES: [&str; 3] = ["auto", "light", "dark"];
const MAX_COLORS: usize = 3;
const MAX_THEME_CHARS: usize = 500;

#[derive(Debug, Clone, Deserialize)]
pub struct SpaceTheme {
    pub mode: String,
    pub colors: Vec<String>,
    pub grain: f64,
    pub angle: f64,
}

fn is_hex_color(value: &str) -> bool {
    let digits = value.strip_prefix('#').unwrap_or("");
    digits.len() == 6 && digits.chars().all(|c| c.is_ascii_hexdigit())
}

fn unit_number(value: f64) -> f64 {
    if !value.is_finite() {
        return 0.0;
    }
    (value.clamp(0.0, 1.0) * 1000.0).round() / 1000.0
}

pub fn theme_json(theme: &SpaceTheme) -> Result<String> {
    if !MODES.contains(&theme.mode.as_str()) {
        return Err("unknown theme mode".to_string());
    }
    if theme.colors.is_empty() || theme.colors.len() > MAX_COLORS {
        return Err("a theme needs one to three colors".to_string());
    }
    if !theme.colors.iter().all(|color| is_hex_color(color)) {
        return Err("theme colors must look like #rrggbb".to_string());
    }
    let colors: Vec<String> = theme.colors.iter().map(|color| format!("\"{}\"", color.to_lowercase())).collect();
    let json = format!(
        r#"{{"mode":"{}","colors":[{}],"grain":{},"angle":{}}}"#,
        theme.mode,
        colors.join(","),
        unit_number(theme.grain),
        unit_number(theme.angle)
    );
    if json.chars().count() > MAX_THEME_CHARS {
        return Err("this theme is too long".to_string());
    }
    Ok(json)
}

impl Store {
    pub fn set_space_theme(&self, id: i64, theme: &SpaceTheme) -> Result<Space> {
        let json = theme_json(theme)?;
        self.get_space(id)?;
        self.conn
            .execute("UPDATE spaces SET theme = ?1 WHERE id = ?2", params![json, id])
            .map_err(db_err)?;
        self.get_space(id)
    }
}
