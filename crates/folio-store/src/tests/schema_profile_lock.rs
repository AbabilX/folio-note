use super::new_store;

#[test]
fn only_one_profile_and_one_lock_row_can_exist() {
    let store = new_store();
    assert!(store.insert_raw_row("INSERT INTO profile (id, name) VALUES (2, 'x')").is_err());
    assert!(store.insert_raw_row("INSERT INTO app_lock (id, salt, hash, rounds) VALUES (2, x'00', x'00', 1)").is_err());
}

impl crate::Store {
    pub(super) fn insert_raw_row(&self, sql: &str) -> Result<usize, String> {
        self.conn.execute(sql, []).map_err(crate::db_err)
    }

    pub(super) fn raw_lock_row_contains(&self, needle: &[u8]) -> Result<bool, String> {
        let row: (Vec<u8>, Vec<u8>) = self
            .conn
            .query_row("SELECT salt, hash FROM app_lock WHERE id = 1", [], |row| Ok((row.get(0)?, row.get(1)?)))
            .map_err(crate::db_err)?;
        let has = |bytes: &[u8]| bytes.windows(needle.len()).any(|window| window == needle);
        Ok(has(&row.0) || has(&row.1))
    }
}
