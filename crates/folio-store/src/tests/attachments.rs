use super::{new_store, temp_dir};

#[test]
fn writes_file_to_disk() {
    let store = new_store();
    let dir = temp_dir();
    let att = store.save_attachment(b"hello", "note.TXT", "text/plain", &dir).unwrap();
    let path = dir.join(format!("{}.txt", att.id));
    assert_eq!(att.path, path.to_string_lossy());
    assert_eq!(std::fs::read(&path).unwrap(), b"hello");
    assert!(!dir.join(format!("{}.txt.partial", att.id)).exists());
    assert_eq!(att.size, 5);
}

#[test]
fn id_is_sha256_hex() {
    let store = new_store();
    let att = store.save_attachment(b"abc", "a.txt", "text/plain", &temp_dir()).unwrap();
    assert_eq!(att.id, "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
}

#[test]
fn same_bytes_same_row() {
    let store = new_store();
    let dir = temp_dir();
    let first = store.save_attachment(b"same", "one.png", "image/png", &dir).unwrap();
    let second = store.save_attachment(b"same", "two.pdf", "application/pdf", &dir).unwrap();
    assert_eq!(first.id, second.id);
    assert_eq!(second.name, "one.png");
    assert_eq!(std::fs::read_dir(&dir).unwrap().count(), 1);
}

#[test]
fn gets_saved_attachment() {
    let store = new_store();
    let dir = temp_dir();
    let saved = store.save_attachment(b"x", "doc.pdf", "application/pdf", &dir).unwrap();
    let found = store.get_attachment(&saved.id, &dir).unwrap();
    assert_eq!((found.kind.as_str(), found.path), ("pdf", saved.path));
    assert!(store.get_attachment("missing", &dir).is_err());
}

#[test]
fn refuses_oversize_file() {
    let store = new_store();
    let big = vec![0u8; 200 * 1024 * 1024 + 1];
    assert!(store.save_attachment(&big, "big.bin", "", &temp_dir()).is_err());
}

#[test]
fn svg_is_not_image() {
    let store = new_store();
    let att = store.save_attachment(b"<svg/>", "x.svg", "image/svg+xml", &temp_dir()).unwrap();
    assert_eq!(att.kind, "other");
}

#[test]
fn docx_saves_as_doc_and_backfills_legacy_rows() {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let db = dir.join("folio.db");
    let store = crate::Store::open(&db).unwrap();
    let att = store
        .save_attachment(
            b"PK\x03\x04",
            "Assignment Cover Template.docx",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            &dir,
        )
        .unwrap();
    assert_eq!(att.kind, "doc");

    // Simulate an older DB row saved before Word preview existed.
    let conn = rusqlite::Connection::open(&db).unwrap();
    conn.execute("UPDATE attachments SET kind = 'other' WHERE id = ?1", [&att.id])
        .unwrap();
    drop(conn);
    drop(store);

    let reopened = crate::Store::open(&db).unwrap();
    let migrated = reopened.get_attachment(&att.id, &dir).unwrap();
    assert_eq!(migrated.kind, "doc");
}
