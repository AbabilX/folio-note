use super::fixture::{temp_dir, write_zip, write_zip_with_symlink};
use crate::limits::Limits;
use crate::source::Source;
use crate::source_zip::ZipSource;

#[test]
fn zip_slip_and_absolute_entries_refuse_the_whole_zip() {
    let dir = temp_dir("slip");
    for bad in ["../evil.md", "/abs.md", "a/../../evil.md"] {
        let path = dir.0.join("bad.zip");
        write_zip(&path, &[("good.md", b"ok"), (bad, b"x")]);
        assert!(ZipSource::open(&path, &Limits::DEFAULT).is_err(), "{bad}");
    }
}

#[test]
fn symlinks_are_skipped_and_hidden_files_ignored() {
    let dir = temp_dir("link");
    let path = dir.0.join("link.zip");
    write_zip_with_symlink(&path, "link.md", "/etc/passwd");
    let source = ZipSource::open(&path, &Limits::DEFAULT).unwrap();
    assert_eq!(source.paths(), ["ok.md".to_string()]);
    assert_eq!(source.skipped(), 1);
}

#[test]
fn one_shared_top_folder_is_dropped_and_hidden_skipped() {
    let dir = temp_dir("top");
    let path = dir.0.join("top.zip");
    write_zip(&path, &[("Vault/a.md", b"a"), ("Vault/sub/b.md", b"b"), ("Vault/.obsidian/x.json", b"{}")]);
    let mut source = ZipSource::open(&path, &Limits::DEFAULT).unwrap();
    assert_eq!(source.paths(), ["a.md".to_string(), "sub/b.md".to_string()]);
    assert_eq!(source.read("sub/b.md").unwrap(), b"b");
}

#[test]
fn size_and_entry_caps_are_enforced() {
    let dir = temp_dir("caps");
    let path = dir.0.join("caps.zip");
    write_zip(&path, &[("a.md", b"12345"), ("b.md", b"1"), ("c.md", b"1")]);
    let small_file = Limits { max_file: 4, ..Limits::DEFAULT };
    let source = ZipSource::open(&path, &small_file).unwrap();
    assert_eq!((source.paths().len(), source.skipped()), (2, 1));
    assert!(ZipSource::open(&path, &Limits { max_total: 3, ..Limits::DEFAULT }).is_err());
    assert!(ZipSource::open(&path, &Limits { max_entries: 2, ..Limits::DEFAULT }).is_err());
}

#[test]
fn bytes_actually_read_are_capped_in_total() {
    let dir = temp_dir("readcap");
    let path = dir.0.join("read.zip");
    write_zip(&path, &[("a.md", b"1234"), ("b.md", b"5678")]);
    let mut source = ZipSource::open(&path, &Limits::DEFAULT).unwrap();
    source.set_read_budget(6);
    assert!(source.read("a.md").is_ok());
    assert!(source.read("b.md").is_err());
}
