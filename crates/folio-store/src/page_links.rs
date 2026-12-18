use super::{Result, db_err};
use rusqlite::{Connection, Transaction, TransactionBehavior};

const FOLIO_LINKS_VERSION: i64 = 1;

const RENAME_OLD_LINKS: &str = "
UPDATE nodes SET content = REPLACE(content, 'cairn://page/', 'folio://page/') WHERE content LIKE '%cairn://page/%';
UPDATE page_versions SET content = REPLACE(content, 'cairn://page/', 'folio://page/') WHERE content LIKE '%cairn://page/%';
UPDATE agent_changes SET before = REPLACE(before, 'cairn://page/', 'folio://page/') WHERE before LIKE '%cairn://page/%';
UPDATE agent_changes SET after = REPLACE(after, 'cairn://page/', 'folio://page/') WHERE after LIKE '%cairn://page/%';
";

fn links_version(conn: &Connection) -> Result<i64> {
    conn.pragma_query_value(None, "user_version", |row| row.get(0)).map_err(db_err)
}

pub fn rename_old_page_links(conn: &Connection) -> Result<()> {
    if links_version(conn)? >= FOLIO_LINKS_VERSION {
        return Ok(());
    }
    let transaction = Transaction::new_unchecked(conn, TransactionBehavior::Immediate).map_err(db_err)?;
    if links_version(&transaction)? < FOLIO_LINKS_VERSION {
        transaction.execute_batch(RENAME_OLD_LINKS).map_err(db_err)?;
        transaction.pragma_update(None, "user_version", FOLIO_LINKS_VERSION).map_err(db_err)?;
    }
    transaction.commit().map_err(db_err)
}
