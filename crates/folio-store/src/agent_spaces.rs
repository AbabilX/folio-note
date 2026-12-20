use super::agent_icons::emoji_icon;
use super::{Result, Space, Store, db_err, rules};
use rusqlite::params;

pub const MAX_SPACES: usize = 50;

impl Store {
    pub fn add_space(&self, name: &str, icon: &str) -> Result<Space> {
        let icon = emoji_icon(icon)?;
        let transaction = self.write_transaction()?;
        if self.list_spaces()?.len() >= MAX_SPACES {
            return Err(format!("there can be at most {MAX_SPACES} spaces"));
        }
        let space = self.create_space(name, &icon)?;
        transaction.commit().map_err(db_err)?;
        Ok(space)
    }

    pub fn rename_space(&self, id: i64, name: &str, icon: Option<&str>) -> Result<Space> {
        let name = rules::text(name, 40, "space name")?;
        let transaction = self.write_transaction()?;
        let current = self.get_space(id)?;
        let icon = match icon {
            Some(icon) => emoji_icon(icon)?,
            None => current.icon,
        };
        self.conn
            .execute("UPDATE spaces SET name = ?1, icon = ?2 WHERE id = ?3", params![name, icon, id])
            .map_err(db_err)?;
        transaction.commit().map_err(db_err)?;
        self.get_space(id)
    }
}
