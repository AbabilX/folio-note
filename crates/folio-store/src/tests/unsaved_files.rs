use super::temp_dir;
use crate::Store;
use std::path::{Path, PathBuf};
use std::sync::Barrier;
use std::time::{Duration, Instant};

fn notebook() -> (PathBuf, PathBuf) {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    (dir.join("folio.db"), dir.join("files"))
}

fn open(path: &Path) -> Store {
    Store::open_waiting(path, Duration::from_secs(20)).unwrap()
}

fn undone_save(store: &Store, bytes: &[u8], name: &str, files_dir: &Path) {
    let outcome: Result<(), String> = store.in_one_write(|| {
        store.save_attachment(bytes, name, "text/plain", files_dir)?;
        Err("undo".to_string())
    });
    assert!(outcome.is_err());
}

fn names(files_dir: &Path) -> Vec<String> {
    let entries = std::fs::read_dir(files_dir).unwrap();
    entries.map(|entry| entry.unwrap().file_name().to_string_lossy().into_owned()).collect()
}

#[test]
fn a_file_of_an_undone_write_is_removed() {
    let (path, files_dir) = notebook();
    let store = open(&path);
    let kept = store.save_attachment(b"kept", "k.txt", "text/plain", &files_dir).unwrap();
    undone_save(&store, b"undone", "u.txt", &files_dir);
    store.settle_unsaved_files(&files_dir).unwrap();
    assert_eq!(names(&files_dir), [format!("{}.txt", kept.id)]);
    assert_eq!(std::fs::read(kept.path).unwrap(), b"kept");
}

#[test]
fn files_of_a_crashed_write_are_removed_by_the_next_start() {
    let (path, files_dir) = notebook();
    undone_save(&open(&path), b"crashed", "c.txt", &files_dir);
    let id = crate::files::sha256_hex(b"crashed");
    std::fs::write(files_dir.join(format!("{id}.txt.partial")), b"cra").unwrap();
    open(&path).settle_unsaved_files_if_free(&files_dir);
    assert!(names(&files_dir).is_empty(), "{:?}", names(&files_dir));
}

#[test]
fn files_of_a_saved_write_stay_when_it_crashed_right_after() {
    let (path, files_dir) = notebook();
    let crashing = open(&path);
    let saved = crashing.in_one_write(|| crashing.save_attachment(b"saved", "s.txt", "text/plain", &files_dir)).unwrap();
    drop(crashing);
    open(&path).settle_unsaved_files_if_free(&files_dir);
    assert_eq!(names(&files_dir), [format!("{}.txt", saved.id)]);
    assert_eq!(std::fs::read(saved.path).unwrap(), b"saved");
}

#[test]
fn only_marked_files_are_ever_removed() {
    let (path, files_dir) = notebook();
    let store = open(&path);
    let unknown = format!("{}.pdf", "a".repeat(64));
    std::fs::create_dir_all(&files_dir).unwrap();
    std::fs::write(files_dir.join(&unknown), b"from an older notebook").unwrap();
    undone_save(&store, b"undone", "u.txt", &files_dir);
    for odd in ["notes.txt", "..", "x.y.z", &format!("{}.p/f", "b".repeat(64))] {
        let _ = std::fs::write(files_dir.join(".unsaved").join(odd), b"");
    }
    std::fs::write(files_dir.join("notes.txt"), b"mine").unwrap();
    store.settle_unsaved_files(&files_dir).unwrap();
    assert_eq!(std::fs::read(files_dir.join(&unknown)).unwrap(), b"from an older notebook");
    assert_eq!(std::fs::read(files_dir.join("notes.txt")).unwrap(), b"mine");
}

#[test]
fn a_file_already_on_disk_is_never_marked() {
    let (path, files_dir) = notebook();
    let store = open(&path);
    let id = crate::files::sha256_hex(b"older");
    std::fs::create_dir_all(&files_dir).unwrap();
    std::fs::write(files_dir.join(format!("{id}.txt")), b"older").unwrap();
    undone_save(&store, b"older", "o.txt", &files_dir);
    store.settle_unsaved_files(&files_dir).unwrap();
    assert_eq!(names(&files_dir), [format!("{id}.txt")]);
}

#[test]
fn a_file_someone_else_saved_meanwhile_stays() {
    let (path, files_dir) = notebook();
    let store = open(&path);
    undone_save(&store, b"both", "a.txt", &files_dir);
    let theirs = open(&path).save_attachment(b"both", "a.txt", "text/plain", &files_dir).unwrap();
    store.settle_unsaved_files(&files_dir).unwrap();
    assert_eq!(std::fs::read(theirs.path).unwrap(), b"both");
}

#[test]
fn a_start_does_not_wait_for_a_long_write_and_leaves_its_files() {
    let (path, files_dir) = notebook();
    let (busy, starting) = (open(&path), open(&path));
    busy.in_one_write(|| {
        let saved = busy.save_attachment(b"in progress", "p.txt", "text/plain", &files_dir)?;
        let started = Instant::now();
        starting.settle_unsaved_files_if_free(&files_dir);
        assert!(started.elapsed() < Duration::from_secs(2));
        assert_eq!(std::fs::read(saved.path).unwrap(), b"in progress");
        Ok(())
    })
    .unwrap();
    starting.create_node(1, None, "page", "waits as before", None).unwrap();
}

#[test]
fn saving_and_cleaning_the_same_file_at_once_never_loses_it() {
    for round in 0..60 {
        let (path, files_dir) = notebook();
        let bytes = format!("round {round}").into_bytes();
        let (undoer, saver, gate) = (open(&path), open(&path), Barrier::new(2));
        undone_save(&undoer, &bytes, "r.txt", &files_dir);
        let saved = std::thread::scope(|scope| {
            let (gate, files_dir, bytes) = (&gate, &files_dir, &bytes);
            scope.spawn(move || {
                gate.wait();
                undoer.settle_unsaved_files(files_dir).unwrap();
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
