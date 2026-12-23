use super::{Result, Store, db_err, page_links, schema, search_index};
use rusqlite::Connection;
use rusqlite::backup::Backup;
use std::path::Path;
use std::time::Duration;

const REQUIRED_TABLES: [&str; 3] = ["spaces", "nodes", "attachments"];
const PAGES_PER_STEP: std::os::raw::c_int = 1000;

fn path_text(path: &Path) -> Result<&str> {
    path.to_str().ok_or_else(|| "this path cannot be used".to_string())
}

fn has_table(conn: &Connection, name: &str) -> rusqlite::Result<bool> {
    conn.query_row("SELECT EXISTS (SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?1)", [name], |row| row.get(0))
}

fn has_unsafe_attachment(conn: &Connection) -> rusqlite::Result<bool> {
    let mut statement = conn.prepare("SELECT id, ext FROM attachments")?;
    let rows = statement.query_map([], |row| Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?)))?;
    for row in rows {
        let (id, ext) = row?;
        let id_ok = id.len() == 64 && id.chars().all(|c| c.is_ascii_hexdigit());
        let ext_ok = (1..=8).contains(&ext.len()) && ext.chars().all(|c| c.is_ascii_alphanumeric());
        if !id_ok || !ext_ok {
            return Ok(true);
        }
    }
    Ok(false)
}

impl Store {
    pub fn backup_to(&self, dest: &Path) -> Result<()> {
        if dest.exists() {
            return Err("the backup file already exists".to_string());
        }
        self.conn.execute("VACUUM INTO ?1", [path_text(dest)?]).map_err(db_err)?;
        Ok(())
    }

    pub fn check_backup_file(path: &Path) -> Result<()> {
        let refused = |_| "this is not a Folio Note backup".to_string();
        let conn = Connection::open(path).map_err(refused)?;
        let verdict: String = conn.query_row("PRAGMA integrity_check", [], |row| row.get(0)).map_err(refused)?;
        if verdict != "ok" {
            return Err("this backup is damaged".to_string());
        }
        for table in REQUIRED_TABLES {
            if !has_table(&conn, table).map_err(refused)? {
                return Err("this is not a Folio Note backup".to_string());
            }
        }
        if has_unsafe_attachment(&conn).map_err(refused)? {
            return Err("this backup is damaged".to_string());
        }
        Ok(())
    }

    pub fn restore_from(&mut self, path: &Path) -> Result<()> {
        Self::check_backup_file(path)?;
        let source = Connection::open(path).map_err(db_err)?;
        {
            let backup = Backup::new(&source, &mut self.conn).map_err(db_err)?;
            backup.run_to_completion(PAGES_PER_STEP, Duration::ZERO, None).map_err(db_err)?;
        }
        self.conn.pragma_update(None, "journal_mode", "WAL").map_err(db_err)?;
        schema::create_tables(&self.conn)?;
        self.drop_bad_properties()?;
        self.drop_bad_databases()?;
        page_links::rename_old_page_links(&self.conn)?;
        search_index::create_search_index(&self.conn)?;
        self.seed_spaces()?;
        self.clear_folder_pins()
    }
}
