use super::{Result, Store, db_err, property_rules};
use rusqlite::{Row, params};
use std::collections::BTreeMap;

pub(super) fn text_at(row: &Row, index: usize) -> rusqlite::Result<Option<String>> {
    Ok(row.get_ref(index)?.as_str().ok().map(String::from))
}

impl Store {
    pub(super) fn drop_bad_properties(&self) -> Result<()> {
        let transaction = self.write_transaction()?;
        self.clean_page_fields()?;
        self.clean_page_tags()?;
        transaction.commit().map_err(db_err)
    }

    fn clean_page_fields(&self) -> Result<()> {
        let mut statement = self.conn.prepare("SELECT page_id, status, date, url FROM page_properties").map_err(db_err)?;
        let rows = statement
            .query_map([], |row| Ok((row.get::<_, i64>(0)?, text_at(row, 1)?, text_at(row, 2)?, text_at(row, 3)?)))
            .map_err(db_err)?
            .collect::<rusqlite::Result<Vec<_>>>()
            .map_err(db_err)?;
        for (page_id, status, date, url) in rows {
            let status = status.and_then(|text| property_rules::status(&text).ok()).unwrap_or_default();
            let date = date.and_then(|text| property_rules::date(&text).ok().flatten());
            let url = url.and_then(|text| property_rules::url(&text).ok().flatten());
            self.conn
                .execute(
                    "UPDATE page_properties SET status = ?2, date = ?3, url = ?4 WHERE page_id = ?1",
                    params![page_id, status, date, url],
                )
                .map_err(db_err)?;
        }
        Ok(())
    }

    fn stored_tags_by_page(&self) -> Result<BTreeMap<i64, Vec<String>>> {
        let mut statement = self
            .conn
            .prepare(
                "SELECT nodes.id, page_tags.tag FROM page_tags JOIN nodes ON nodes.id = page_tags.page_id
                 WHERE nodes.kind = 'page' ORDER BY nodes.id, page_tags.position",
            )
            .map_err(db_err)?;
        let rows = statement.query_map([], |row| Ok((row.get::<_, i64>(0)?, text_at(row, 1)?))).map_err(db_err)?;
        let mut pages: BTreeMap<i64, Vec<String>> = BTreeMap::new();
        for row in rows {
            let (page_id, tag) = row.map_err(db_err)?;
            pages.entry(page_id).or_default().extend(tag);
        }
        Ok(pages)
    }

    fn clean_page_tags(&self) -> Result<()> {
        let pages = self.stored_tags_by_page()?;
        self.conn.execute("DELETE FROM page_tags", []).map_err(db_err)?;
        for (page_id, tags) in pages {
            self.insert_tags(page_id, &property_rules::usable_tags(&tags))?;
        }
        Ok(())
    }
}
