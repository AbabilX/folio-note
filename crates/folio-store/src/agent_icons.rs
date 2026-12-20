use super::{Node, Result, Store, db_err, icon_gallery, now_millis};
use rusqlite::params;

const MAX_ICON_CHARS: usize = 16;
const KEYCAP_BASES: [char; 12] = ['#', '*', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

fn is_direction_control(letter: char) -> bool {
    matches!(letter, '\u{200e}' | '\u{200f}' | '\u{202a}'..='\u{202e}' | '\u{2066}'..='\u{2069}')
}

fn is_emoji_part(letter: char) -> bool {
    if letter.is_ascii() {
        return KEYCAP_BASES.contains(&letter);
    }
    !letter.is_control() && !letter.is_whitespace() && !is_direction_control(letter)
}

pub fn emoji_icon(value: &str) -> Result<String> {
    let trimmed = value.trim();
    let count = trimmed.chars().count();
    if count > MAX_ICON_CHARS || !trimmed.chars().all(is_emoji_part) {
        return Err("an icon is one emoji, or hi:<Name>:<color> from list_icons".to_string());
    }
    Ok(trimmed.to_string())
}

pub fn agent_node_icon(value: &str) -> Result<String> {
    let trimmed = value.trim();
    if trimmed.starts_with(icon_gallery::PREFIX) {
        if icon_gallery::is_gallery_icon(trimmed) {
            return Ok(trimmed.to_string());
        }
        return Err("unknown gallery icon; use a name and color from list_icons".to_string());
    }
    emoji_icon(trimmed)
}

impl Store {
    pub fn set_node_icon(&self, id: i64, icon: &str) -> Result<Node> {
        let icon = agent_node_icon(icon)?;
        let transaction = self.write_transaction()?;
        self.check_unlocked(id)?;
        self.conn
            .execute(
                "UPDATE nodes SET icon = ?1, updated_at = ?2 WHERE id = ?3 AND trashed_at IS NULL",
                params![icon, now_millis(), id],
            )
            .map_err(db_err)?;
        transaction.commit().map_err(db_err)?;
        self.get_node(id)
    }
}
