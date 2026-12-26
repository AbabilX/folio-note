use super::temp_dir;
use crate::{Store, StoredFile};
use std::path::{Path, PathBuf};
use std::sync::Barrier;
use std::time::Duration;

fn notebook() -> (PathBuf, PathBuf) {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    (dir.join("folio.db"), dir.join("files"))
}

fn open(path: &Path) -> Store {
    Store::open_waiting(path, Duration::from_secs(20)).unwrap()
}

fn undone_save(store: &Store, bytes: &[u8], name: &str, files_dir: &Path) -> Vec<StoredFile> {
    let mut added = Vec::new();
    let outcome: Result<(), String> = store.in_one_write(|| {
        let mark = store.newest_file_mark()?;
        store.save_attachment(bytes, name, "text/plain", files_dir)?;
        added = store.files_added_since(mark)?;
        Err("undo".to_string())
    });
    assert!(outcome.is_err());
    added
}

fn count(files_dir: &Path) -> usize {
    std::fs::read_dir(files_dir).unwrap().count()
}

#[test]
fn a_file_of_an_undone_write_is_removed() {
    let (path, files_dir) = notebook();
    let store = open(&path);
    let kept = store.save_attachment(b"kept", "k.txt", "text/plain", &files_dir).unwrap();
    let added = undone_save(&store, b"undone", "u.txt", &files_dir);
    assert_eq!((added.len(), count(&files_dir)), (1, 2));
    store.remove_unsaved_files(&added, &files_dir).unwrap();
    assert_eq!(count(&files_dir), 1);
    assert_eq!(std::fs::read(kept.path).unwrap(), b"kept");
}

#[test]
fn a_file_someone_else_saved_meanwhile_stays() {
    let (path, files_dir) = notebook();
    let store = open(&path);
    let added = undone_save(&store, b"both", "a.txt", &files_dir);
    let theirs = open(&path).save_attachment(b"both", "a.txt", "text/plain", &files_dir).unwrap();
    store.remove_unsaved_files(&added, &files_dir).unwrap();
    assert_eq!(std::fs::read(theirs.path).unwrap(), b"both");
}

#[test]
fn a_file_already_in_the_notebook_is_not_counted_as_added() {
    let (path, files_dir) = notebook();
    let store = open(&path);
    store.save_attachment(b"old", "o.txt", "text/plain", &files_dir).unwrap();
    assert!(undone_save(&store, b"old", "o.txt", &files_dir).is_empty());
}

#[test]
fn saving_and_cleaning_the_same_file_at_once_never_loses_it() {
    for round in 0..60 {
        let (path, files_dir) = notebook();
        let bytes = format!("round {round}").into_bytes();
        let (undoer, saver, gate) = (open(&path), open(&path), Barrier::new(2));
        let added = undone_save(&undoer, &bytes, "r.txt", &files_dir);
        let saved = std::thread::scope(|scope| {
            let (gate, files_dir, bytes, added) = (&gate, &files_dir, &bytes, &added);
            scope.spawn(move || {
                gate.wait();
                undoer.remove_unsaved_files(added, files_dir).unwrap();
            });
            let save = scope.spawn(move || {
                gate.wait();
                saver.save_attachment(bytes, "r.txt", "text/plain", files_dir).unwrap()
            });
            save.join().unwrap()
        });
        assert_eq!(std::fs::read(saved.path).unwrap(), bytes, "round {round}");
    }
}
