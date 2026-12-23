use super::{Result, Store, db_err, now_millis, property_rules};
use rusqlite::{OptionalExtension, params};
use serde::{Deserialize, Deserializer, Serialize};

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize)]
pub struct PageProperties {
    pub tags: Vec<String>,
    pub status: String,
    pub date: Option<String>,
    pub url: Option<String>,
}

#[derive(Debug, Clone, Default, Deserialize)]
#[serde(default)]
pub struct PropertiesChange {
    #[serde(deserialize_with = "null_clears")]
    pub tags: Option<Vec<String>>,
    #[serde(deserialize_with = "null_clears")]
    pub status: Option<String>,
    #[serde(deserialize_with = "null_clears")]
    pub date: Option<String>,
    #[serde(deserialize_with = "null_clears")]
    pub url: Option<String>,
}

fn null_clears<'de, D, T>(deserializer: D) -> std::result::Result<Option<T>, D::Error>
where
    D: Deserializer<'de>,
    T: Deserialize<'de> + Default,
{
    Option::<T>::deserialize(deserializer).map(|value| Some(value.unwrap_or_default()))
}

fn changed(current: &PageProperties, change: &PropertiesChange) -> Result<PageProperties> {
    let mut next = current.clone();
    if let Some(tags) = &change.tags {
        next.tags = property_rules::tags(tags, &current.tags)?;
    }
    if let Some(status) = &change.status {
        next.status = property_rules::status(status)?;
    }
    if let Some(date) = &change.date {
        next.date = property_rules::date(date)?;
    }
    if let Some(url) = &change.url {
        next.url = property_rules::url(url)?;
    }
    Ok(next)
}

impl Store {
    fn check_is_page(&self, id: i64) -> Result<()> {
        if self.get_node(id)?.kind != "page" {
            return Err("only a page has properties".to_string());
        }
        Ok(())
    }

    fn page_tags(&self, id: i64) -> Result<Vec<String>> {
        let mut statement = self
            .conn
            .prepare("SELECT tag FROM page_tags WHERE page_id = ?1 ORDER BY position")
            .map_err(db_err)?;
        let rows = statement.query_map([id], |row| row.get(0)).map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }

    pub fn page_properties(&self, id: i64) -> Result<PageProperties> {
        self.check_is_page(id)?;
        let fields = self
            .conn
            .query_row("SELECT status, date, url FROM page_properties WHERE page_id = ?1", [id], |row| {
                Ok(PageProperties { tags: Vec::new(), status: row.get(0)?, date: row.get(1)?, url: row.get(2)? })
            })
            .optional()
            .map_err(db_err)?
            .unwrap_or_default();
        Ok(PageProperties { tags: self.page_tags(id)?, ..fields })
    }

    fn write_properties(&self, id: i64, properties: &PageProperties) -> Result<()> {
        self.conn
            .execute(
                "INSERT OR REPLACE INTO page_properties (page_id, status, date, url) VALUES (?1, ?2, ?3, ?4)",
                params![id, properties.status, properties.date, properties.url],
            )
            .map_err(db_err)?;
        self.conn.execute("DELETE FROM page_tags WHERE page_id = ?1", [id]).map_err(db_err)?;
        self.insert_tags(id, &properties.tags)
    }

    pub(super) fn insert_tags(&self, id: i64, tags: &[String]) -> Result<()> {
        for (position, text) in tags.iter().enumerate() {
            self.conn
                .execute(
                    "INSERT INTO page_tags (page_id, tag_key, tag, position) VALUES (?1, ?2, ?3, ?4)",
                    params![id, property_rules::key_of(text), text, position as i64],
                )
                .map_err(db_err)?;
        }
        Ok(())
    }

    pub fn set_page_properties(&self, id: i64, change: &PropertiesChange) -> Result<PageProperties> {
        self.change_page_properties(id, change).map(|(_, after)| after)
    }

    pub fn change_page_properties(&self, id: i64, change: &PropertiesChange) -> Result<(PageProperties, PageProperties)> {
        let transaction = self.write_transaction()?;
        self.check_is_page(id)?;
        self.check_unlocked(id)?;
        let current = self.page_properties(id)?;
        let next = changed(&current, change)?;
        if next != current {
            self.write_properties(id, &next)?;
            self.conn
                .execute("UPDATE nodes SET updated_at = ?1 WHERE id = ?2", params![now_millis(), id])
                .map_err(db_err)?;
        }
        transaction.commit().map_err(db_err)?;
        Ok((current, next))
    }

    pub(super) fn copy_properties(&self, source_id: i64, copy_id: i64) -> Result<()> {
        self.conn
            .execute(
                "INSERT INTO page_properties (page_id, status, date, url)
                 SELECT ?2, status, date, url FROM page_properties WHERE page_id = ?1",
                [source_id, copy_id],
            )
            .map_err(db_err)?;
        self.conn
            .execute(
                "INSERT INTO page_tags (page_id, tag_key, tag, position)
                 SELECT ?2, tag_key, tag, position FROM page_tags WHERE page_id = ?1",
                [source_id, copy_id],
            )
            .map_err(db_err)?;
        Ok(())
    }
}
