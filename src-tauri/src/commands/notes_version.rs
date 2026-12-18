use rusqlite::{Connection, OpenFlags};
use std::path::Path;
use std::sync::Mutex;
use tauri::State;

pub struct VersionProbe(pub Mutex<Connection>);

pub fn open_probe(db_path: &Path) -> Result<VersionProbe, String> {
    let connection = Connection::open_with_flags(db_path, OpenFlags::SQLITE_OPEN_READ_ONLY).map_err(|error| error.to_string())?;
    Ok(VersionProbe(Mutex::new(connection)))
}

fn read_version(connection: &Connection) -> Result<i64, String> {
    connection
        .query_row("PRAGMA data_version", [], |row| row.get(0))
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub fn notes_version(probe: State<VersionProbe>) -> Result<i64, String> {
    let connection = probe.0.lock().map_err(|_| "database is busy, try again".to_string())?;
    read_version(&connection)
}

#[cfg(test)]
mod tests {
    use super::*;
    use folio_store::Store;
    use std::path::PathBuf;

    fn temp_db(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("folio-notes-version-{name}-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        dir.join("folio.db")
    }

    fn first_space_id(store: &Store) -> i64 {
        store.list_spaces().unwrap()[0].id
    }

    #[test]
    fn another_connection_writing_changes_the_version() {
        let path = temp_db("other");
        let app_store = Store::open(&path).unwrap();
        let probe = open_probe(&path).unwrap();
        let before = read_version(&probe.0.lock().unwrap()).unwrap();

        let agent_store = Store::open(&path).unwrap();
        let space = first_space_id(&agent_store);
        agent_store.create_node(space, None, "page", "Written by an agent", None).unwrap();

        let after = read_version(&probe.0.lock().unwrap()).unwrap();
        assert_ne!(before, after);
        drop(app_store);
    }

    #[test]
    fn the_app_own_write_changes_the_version_too() {
        let path = temp_db("own");
        let app_store = Store::open(&path).unwrap();
        let probe = open_probe(&path).unwrap();
        let before = read_version(&probe.0.lock().unwrap()).unwrap();

        let space = first_space_id(&app_store);
        app_store.create_node(space, None, "page", "Written by me", None).unwrap();

        let after = read_version(&probe.0.lock().unwrap()).unwrap();
        assert_ne!(before, after);
    }

    #[test]
    fn the_version_stays_when_nothing_is_written() {
        let path = temp_db("quiet");
        let _app_store = Store::open(&path).unwrap();
        let probe = open_probe(&path).unwrap();
        let first = read_version(&probe.0.lock().unwrap()).unwrap();
        let second = read_version(&probe.0.lock().unwrap()).unwrap();
        assert_eq!(first, second);
    }
}
