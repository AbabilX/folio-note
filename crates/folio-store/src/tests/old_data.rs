use super::temp_dir;
use crate::old_data::{MIGRATED_MARKER, OldDataCopy, copy_old_data, old_data_dir_beside};
use crate::{DATABASE_FILE, Store};
use rusqlite::Connection;
use std::fs;
use std::path::{Path, PathBuf};

fn folders() -> (PathBuf, PathBuf) {
    let root = temp_dir();
    let old_dir = root.join("com.lazyhumans.cairn");
    let new_dir = root.join("com.lazyhumans.folionote");
    fs::create_dir_all(&old_dir).unwrap();
    (old_dir, new_dir)
}

fn page_titles(path: &Path) -> Vec<String> {
    let conn = Connection::open(path).unwrap();
    let mut statement = conn.prepare("SELECT title FROM nodes ORDER BY id").unwrap();
    statement.query_map([], |row| row.get(0)).unwrap().map(Result::unwrap).collect()
}

fn listing(dir: &Path) -> Vec<String> {
    let mut names: Vec<String> = fs::read_dir(dir).unwrap().map(|entry| entry.unwrap().file_name().to_string_lossy().into_owned()).collect();
    names.sort();
    names
}

fn old_notes(old_dir: &Path) -> Connection {
    let store = Store::open(&old_dir.join("cairn.db")).unwrap();
    let space = store.list_spaces().unwrap()[0].id;
    store.create_node(space, None, "page", "Checkpointed", None).unwrap();
    drop(store);
    let conn = Connection::open(old_dir.join("cairn.db")).unwrap();
    conn.pragma_update(None, "wal_autocheckpoint", 0).unwrap();
    conn.execute("INSERT INTO nodes (space_id, kind, title, position, updated_at) VALUES (1, 'page', 'Only in WAL', 5, 0)", []).unwrap();
    fs::create_dir_all(old_dir.join("files/ab")).unwrap();
    fs::write(old_dir.join("files/ab/abcdef.png"), b"picture").unwrap();
    fs::create_dir_all(old_dir.join("agent-threads")).unwrap();
    fs::write(old_dir.join("agent-threads/t1.json"), b"{}").unwrap();
    conn
}

#[test]
fn the_old_folder_sits_beside_the_new_one() {
    let found = old_data_dir_beside(Path::new("/Support/com.lazyhumans.folionote"));
    assert_eq!(found, Some(PathBuf::from("/Support/com.lazyhumans.cairn")));
}

#[test]
fn a_fresh_install_copies_nothing() {
    let (old_dir, new_dir) = folders();
    fs::remove_dir_all(&old_dir).unwrap();
    assert_eq!(copy_old_data(&old_dir, &new_dir).unwrap(), OldDataCopy::NotNeeded);
    assert!(!new_dir.exists());
}

#[test]
fn old_notes_are_copied_with_rows_still_in_the_wal() {
    let (old_dir, new_dir) = folders();
    let writer = old_notes(&old_dir);
    assert!(old_dir.join("cairn.db-wal").exists());
    let old_listing = listing(&old_dir);
    assert_eq!(copy_old_data(&old_dir, &new_dir).unwrap(), OldDataCopy::Copied);
    assert_eq!(listing(&old_dir), old_listing);
    drop(writer);
    let titles = page_titles(&new_dir.join(DATABASE_FILE));
    assert!(titles.contains(&"Checkpointed".to_string()));
    assert!(titles.contains(&"Only in WAL".to_string()));
    assert_eq!(fs::read(new_dir.join("files/ab/abcdef.png")).unwrap(), b"picture");
    assert_eq!(fs::read(new_dir.join("agent-threads/t1.json")).unwrap(), b"{}");
    assert!(new_dir.join(MIGRATED_MARKER).is_file());
    assert!(!new_dir.join("cairn.db").exists());
    assert_eq!(page_titles(&old_dir.join("cairn.db")), titles);
    assert!(!new_dir.with_file_name("com.lazyhumans.folionote.migrating").exists());
}

#[test]
fn an_empty_files_folder_in_the_new_place_does_not_block_the_copy() {
    let (old_dir, new_dir) = folders();
    drop(old_notes(&old_dir));
    fs::create_dir_all(new_dir.join("files")).unwrap();
    assert_eq!(copy_old_data(&old_dir, &new_dir).unwrap(), OldDataCopy::Copied);
    assert!(new_dir.join("files/ab/abcdef.png").is_file());
}

#[test]
fn when_both_exist_nothing_is_touched() {
    let (old_dir, new_dir) = folders();
    drop(old_notes(&old_dir));
    fs::create_dir_all(&new_dir).unwrap();
    drop(Store::open(&new_dir.join(DATABASE_FILE)).unwrap());
    let before = listing(&new_dir);
    assert_eq!(copy_old_data(&old_dir, &new_dir).unwrap(), OldDataCopy::NotNeeded);
    assert_eq!(listing(&new_dir), before);
    assert!(!page_titles(&new_dir.join(DATABASE_FILE)).contains(&"Checkpointed".to_string()));
}

#[cfg(unix)]
#[test]
fn links_inside_the_old_folder_are_not_followed() {
    let (old_dir, new_dir) = folders();
    drop(old_notes(&old_dir));
    let secret = old_dir.with_file_name("secret.txt");
    fs::write(&secret, b"outside").unwrap();
    std::os::unix::fs::symlink(&secret, old_dir.join("files/ab/escape.png")).unwrap();
    std::os::unix::fs::symlink(old_dir.parent().unwrap(), old_dir.join("whole-parent")).unwrap();
    assert_eq!(copy_old_data(&old_dir, &new_dir).unwrap(), OldDataCopy::Copied);
    assert!(fs::symlink_metadata(new_dir.join("files/ab/escape.png")).is_err());
    assert!(fs::symlink_metadata(new_dir.join("whole-parent")).is_err());
}

#[cfg(unix)]
#[test]
fn a_failed_copy_leaves_no_half_data_behind() {
    use std::os::unix::fs::PermissionsExt;
    let (old_dir, new_dir) = folders();
    drop(old_notes(&old_dir));
    let unreadable = old_dir.join("files/ab/locked.png");
    fs::write(&unreadable, b"x").unwrap();
    fs::set_permissions(&unreadable, fs::Permissions::from_mode(0o000)).unwrap();
    let result = copy_old_data(&old_dir, &new_dir);
    fs::set_permissions(&unreadable, fs::Permissions::from_mode(0o600)).unwrap();
    assert!(result.is_err());
    assert!(!new_dir.join(DATABASE_FILE).exists());
    assert!(!new_dir.with_file_name("com.lazyhumans.folionote.migrating").exists());
    assert!(old_dir.join("cairn.db").is_file());
    assert_eq!(copy_old_data(&old_dir, &new_dir).unwrap(), OldDataCopy::Copied);
}

#[test]
fn an_old_database_that_was_closed_cleanly_is_copied() {
    let (old_dir, new_dir) = folders();
    drop(old_notes(&old_dir));
    assert!(!old_dir.join("cairn.db-wal").exists());
    let old_listing = listing(&old_dir);
    assert_eq!(copy_old_data(&old_dir, &new_dir).unwrap(), OldDataCopy::Copied);
    assert!(page_titles(&new_dir.join(DATABASE_FILE)).contains(&"Only in WAL".to_string()));
    assert_eq!(listing(&old_dir), old_listing);
}
