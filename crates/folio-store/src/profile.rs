use super::{Result, Store, db_err, now_millis};
use rusqlite::{OptionalExtension, params};
use serde::Serialize;

const MAX_NAME_CHARS: usize = 40;
const ATTACHMENT_ID_LENGTH: usize = 64;

#[derive(Debug, Clone, Serialize)]
pub struct Profile {
    pub name: String,
    pub avatar_attachment: Option<String>,
    pub onboarded_at: i64,
}

fn clean_profile_name(name: &str) -> Result<String> {
    let trimmed = name.trim();
    if trimmed.is_empty() {
        return Err("please type your name".to_string());
    }
    if trimmed.chars().count() > MAX_NAME_CHARS {
        return Err("a name can be at most 40 characters".to_string());
    }
    if trimmed.chars().any(char::is_control) {
        return Err("a name cannot have line breaks or hidden characters".to_string());
    }
    Ok(trimmed.to_string())
}

fn looks_like_attachment_id(id: &str) -> bool {
    id.len() == ATTACHMENT_ID_LENGTH && id.bytes().all(|byte| matches!(byte, b'0'..=b'9' | b'a'..=b'f'))
}

impl Store {
    pub fn get_profile(&self) -> Result<Option<Profile>> {
        self.conn
            .query_row(
                "SELECT name, avatar_attachment, COALESCE(onboarded_at, 0) FROM profile WHERE id = 1",
                [],
                |row| Ok(Profile { name: row.get(0)?, avatar_attachment: row.get(1)?, onboarded_at: row.get(2)? }),
            )
            .optional()
            .map_err(db_err)
    }

    pub fn save_profile(&self, name: &str, avatar: Option<&str>) -> Result<Profile> {
        let name = clean_profile_name(name)?;
        if let Some(id) = avatar {
            if !looks_like_attachment_id(id) {
                return Err("image not found".to_string());
            }
            self.image_attachment_exists(id)?;
        }
        self.conn
            .execute(
                "INSERT INTO profile (id, name, avatar_attachment, onboarded_at) VALUES (1, ?1, ?2, ?3)
                 ON CONFLICT (id) DO UPDATE SET name = excluded.name, avatar_attachment = excluded.avatar_attachment",
                params![name, avatar, now_millis()],
            )
            .map_err(db_err)?;
        self.get_profile()?.ok_or_else(|| "profile was not saved".to_string())
    }
}
