use super::{Result, Store, db_err};
use rusqlite::{Connection, OptionalExtension, Transaction, TransactionBehavior, params};

const BANGLA_WORD_PARTS: &str = "\u{981}\u{982}\u{983}\u{9bc}\u{9be}\u{9bf}\u{9c0}\u{9c1}\u{9c2}\u{9c3}\u{9c4}\u{9c7}\u{9c8}\u{9cb}\u{9cc}\u{9cd}\u{9d7}\u{9e2}\u{9e3}\u{9fe}\u{200c}\u{200d}";

const TRIGGERS: &str = "
CREATE TRIGGER IF NOT EXISTS search_after_insert AFTER INSERT ON nodes WHEN new.kind = 'page'
BEGIN INSERT OR IGNORE INTO search_pending (node_id) VALUES (new.id); END;

CREATE TRIGGER IF NOT EXISTS search_after_update AFTER UPDATE OF title, content ON nodes WHEN new.kind = 'page'
BEGIN INSERT OR IGNORE INTO search_pending (node_id) VALUES (new.id); END;

CREATE TRIGGER IF NOT EXISTS search_after_delete AFTER DELETE ON nodes
BEGIN
    DELETE FROM pages_fts WHERE rowid = old.id;
    DELETE FROM search_pending WHERE node_id = old.id;
END;
";

fn index_table_sql() -> String {
    format!(
        "CREATE TABLE IF NOT EXISTS search_pending (node_id INTEGER PRIMARY KEY);
         CREATE VIRTUAL TABLE IF NOT EXISTS pages_fts USING fts5(title, body, prefix = '1 2 3',
         tokenize = \"unicode61 remove_diacritics 2 tokenchars '{BANGLA_WORD_PARTS}'\");"
    )
}

fn has_index_table(conn: &Connection) -> Result<bool> {
    conn.query_row("SELECT EXISTS (SELECT 1 FROM sqlite_master WHERE name = 'pages_fts')", [], |row| row.get(0))
        .map_err(db_err)
}

pub fn create_search_index(conn: &Connection) -> Result<()> {
    if has_index_table(conn)? {
        return conn.execute_batch(TRIGGERS).map_err(db_err);
    }
    let transaction = Transaction::new_unchecked(conn, TransactionBehavior::Immediate).map_err(db_err)?;
    if !has_index_table(&transaction)? {
        transaction.execute_batch(&index_table_sql()).map_err(db_err)?;
        transaction
            .execute("INSERT OR IGNORE INTO search_pending (node_id) SELECT id FROM nodes WHERE kind = 'page'", [])
            .map_err(db_err)?;
    }
    transaction.execute_batch(TRIGGERS).map_err(db_err)?;
    index_pending_pages(&transaction)?;
    transaction.commit().map_err(db_err)
}

fn page_text(content: &str) -> String {
    if content.trim().is_empty() {
        return String::new();
    }
    let text = match serde_json::from_str(content) {
        Ok(doc) => folio_markdown::doc_to_text(&doc),
        Err(_) => content.to_string(),
    };
    text.replace(['\u{1}', '\u{2}'], " ")
}

fn index_one_page(conn: &Connection, id: i64) -> Result<()> {
    conn.execute("DELETE FROM pages_fts WHERE rowid = ?1", [id]).map_err(db_err)?;
    let page: Option<(String, String)> = conn
        .query_row("SELECT title, content FROM nodes WHERE id = ?1 AND kind = 'page'", [id], |row| {
            Ok((row.get(0)?, row.get(1)?))
        })
        .optional()
        .map_err(db_err)?;
    if let Some((title, content)) = page {
        conn.execute(
            "INSERT INTO pages_fts (rowid, title, body) VALUES (?1, ?2, ?3)",
            params![id, title, page_text(&content)],
        )
        .map_err(db_err)?;
    }
    conn.execute("DELETE FROM search_pending WHERE node_id = ?1", [id]).map_err(db_err)?;
    Ok(())
}

fn index_pending_pages(conn: &Connection) -> Result<()> {
    let mut statement = conn.prepare("SELECT node_id FROM search_pending").map_err(db_err)?;
    let ids = statement.query_map([], |row| row.get::<_, i64>(0)).map_err(db_err)?;
    let ids = ids.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)?;
    ids.into_iter().try_for_each(|id| index_one_page(conn, id))
}

impl Store {
    pub(super) fn catch_up_search_index(&self) -> Result<()> {
        let has_pending: bool = self
            .conn
            .query_row("SELECT EXISTS (SELECT 1 FROM search_pending)", [], |row| row.get(0))
            .map_err(db_err)?;
        if !has_pending {
            return Ok(());
        }
        let transaction = self.write_transaction()?;
        index_pending_pages(&transaction)?;
        transaction.commit().map_err(db_err)
    }
}
