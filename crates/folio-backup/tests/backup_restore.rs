mod common;

use common::{Notes, fresh_dir, zip_names};
use folio_backup::{create_backup, inspect_backup, restore_backup};
use std::io::Write;
use std::path::Path;
use zip::write::SimpleFileOptions;

fn titles(notes: &Notes) -> Vec<String> {
    let space = notes.space();
    notes.store.lock().unwrap().list_nodes(space).unwrap().into_iter().map(|node| node.title).collect()
}

fn zip_of(path: &Path, entries: &[(&str, &[u8])]) {
    let mut writer = zip::ZipWriter::new(std::fs::File::create(path).unwrap());
    for (name, bytes) in entries {
        writer.start_file(*name, SimpleFileOptions::default()).unwrap();
        writer.write_all(bytes).unwrap();
    }
    writer.finish().unwrap();
}

#[test]
fn a_backup_holds_the_database_and_every_stored_file() {
    let notes = Notes::new();
    notes.page(None, "Kept", "x", &[]);
    let id = notes.attach("a.pdf", b"PDF");
    std::fs::write(notes.files_dir.join("stray.txt"), b"not ours").unwrap();
    let out = fresh_dir("backup").join("b.zip");

    create_backup(&notes.store, &notes.files_dir, &notes.work_dir, &out).unwrap();

    assert_eq!(zip_names(&out), ["files/".to_string() + &id + ".pdf", "folio.db".to_string()]);
    assert_eq!(inspect_backup(&out).unwrap().files, 1);
    assert_eq!(std::fs::read_dir(&notes.work_dir).unwrap().count(), 0);
    assert!(!out.with_extension("zip.partial").exists());
}

#[test]
fn restoring_brings_back_notes_and_files_after_a_safety_backup() {
    let notes = Notes::new();
    notes.page(None, "Old note", "x", &[]);
    let id = notes.attach("a.pdf", b"PDF");
    let archive = fresh_dir("restore").join("b.zip");
    create_backup(&notes.store, &notes.files_dir, &notes.work_dir, &archive).unwrap();

    let node = notes.node(None, "page", "Newer note");
    notes.store.lock().unwrap().delete_node(node.id).unwrap();
    notes.page(None, "Newer page", "y", &[]);
    std::fs::remove_file(notes.files_dir.join(format!("{id}.pdf"))).unwrap();
    let safety = fresh_dir("safety");

    restore_backup(&notes.store, &notes.files_dir, &notes.work_dir, &safety, &archive).unwrap();

    assert_eq!(titles(&notes), ["Old note"]);
    assert_eq!(std::fs::read(notes.files_dir.join(format!("{id}.pdf"))).unwrap(), b"PDF");
    let safety_zips: Vec<_> = std::fs::read_dir(&safety).unwrap().collect();
    assert_eq!(safety_zips.len(), 1);
    assert_eq!(std::fs::read_dir(&notes.work_dir).unwrap().count(), 0);
}

#[test]
fn the_safety_backup_holds_what_was_there_before() {
    let notes = Notes::new();
    notes.page(None, "Before", "x", &[]);
    let archive = fresh_dir("sb").join("b.zip");
    create_backup(&notes.store, &notes.files_dir, &notes.work_dir, &archive).unwrap();
    notes.page(None, "Unsaved newer work", "y", &[]);
    let safety = fresh_dir("sb-safety");
    restore_backup(&notes.store, &notes.files_dir, &notes.work_dir, &safety, &archive).unwrap();

    let saved = std::fs::read_dir(&safety).unwrap().next().unwrap().unwrap().path();
    let other = fresh_dir("sb-other");
    let other_store = Notes::new();
    restore_backup(&other_store.store, &other_store.files_dir, &other_store.work_dir, &other, &saved).unwrap();
    assert_eq!(titles(&other_store), ["Before", "Unsaved newer work"]);
}

#[test]
fn zip_slip_names_are_refused_and_nothing_changes() {
    let notes = Notes::new();
    notes.page(None, "Safe", "x", &[]);
    let dir = fresh_dir("slip");
    let victim = dir.join("victim.txt");
    for bad in ["../victim.txt", "files/../../victim.txt", "/tmp/victim.txt", "files/..\\victim.txt"] {
        let archive = dir.join("evil.zip");
        zip_of(&archive, &[("folio.db", b"x"), (bad, b"pwned")]);
        assert!(inspect_backup(&archive).is_err(), "{bad}");
        let safety = dir.join("safety");
        assert!(restore_backup(&notes.store, &notes.files_dir, &notes.work_dir, &safety, &archive).is_err(), "{bad}");
    }
    assert!(!victim.exists());
    assert_eq!(titles(&notes), ["Safe"]);
    assert!(!dir.join("safety").exists());
}

#[test]
fn unexpected_entries_and_missing_database_are_refused() {
    let dir = fresh_dir("odd");
    let archive = dir.join("odd.zip");
    zip_of(&archive, &[("notes.txt", b"hi")]);
    assert!(inspect_backup(&archive).is_err());
    zip_of(&archive, &[(&format!("files/{}.png", "ab".repeat(32)), b"x")]);
    assert!(inspect_backup(&archive).is_err());
    std::fs::write(&archive, b"this is not a zip").unwrap();
    assert!(inspect_backup(&archive).is_err());
}

#[test]
fn a_database_that_is_not_ours_is_refused_before_anything_is_touched() {
    let notes = Notes::new();
    notes.page(None, "Safe", "x", &[]);
    let dir = fresh_dir("fakedb");
    let archive = dir.join("fake.zip");
    zip_of(&archive, &[("folio.db", b"definitely not sqlite")]);
    let safety = dir.join("safety");
    assert!(restore_backup(&notes.store, &notes.files_dir, &notes.work_dir, &safety, &archive).is_err());
    assert_eq!(titles(&notes), ["Safe"]);
    assert!(!safety.exists());
}
