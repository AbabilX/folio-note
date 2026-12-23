use super::{Result, Store, db_err};
use rusqlite::Connection;
use std::ops::Deref;

const NESTED_BEGIN: &str = "SAVEPOINT folio_write";
const NESTED_COMMIT: &str = "RELEASE folio_write";
const NESTED_ROLLBACK: &str = "ROLLBACK TO folio_write; RELEASE folio_write";

pub(crate) struct WriteScope<'a> {
    conn: &'a Connection,
    nested: bool,
    open: bool,
}

impl WriteScope<'_> {
    pub(crate) fn commit(mut self) -> rusqlite::Result<()> {
        self.conn.execute_batch(if self.nested { NESTED_COMMIT } else { "COMMIT" })?;
        self.open = false;
        Ok(())
    }
}

impl Deref for WriteScope<'_> {
    type Target = Connection;

    fn deref(&self) -> &Connection {
        self.conn
    }
}

impl Drop for WriteScope<'_> {
    fn drop(&mut self) {
        if self.open {
            let _ = self.conn.execute_batch(if self.nested { NESTED_ROLLBACK } else { "ROLLBACK" });
        }
    }
}

impl Store {
    pub(crate) fn write_transaction(&self) -> Result<WriteScope<'_>> {
        let nested = !self.conn.is_autocommit();
        self.conn.execute_batch(if nested { NESTED_BEGIN } else { "BEGIN IMMEDIATE" }).map_err(db_err)?;
        Ok(WriteScope { conn: &self.conn, nested, open: true })
    }

    pub fn in_one_write<T>(&self, work: impl FnOnce() -> Result<T>) -> Result<T> {
        let scope = self.write_transaction()?;
        let outcome = work()?;
        scope.commit().map_err(db_err)?;
        Ok(outcome)
    }
}
