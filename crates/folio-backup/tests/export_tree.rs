mod common;

use common::{Notes, fresh_dir, zip_names, zip_text};
use folio_backup::{ExportSummary, export_markdown};

#[test]
fn the_tree_becomes_folders_and_markdown_files() {
    let notes = Notes::new();
    let folder = notes.node(None, "folder", "Work");
    notes.page(Some(folder.id), "Plan", "Ship it", &[]);
    let parent = notes.page(None, "Ideas", "Many", &[]);
    notes.page(Some(parent.id), "Child", "Small", &[]);
    notes.node(None, "folder", "Empty");
    let out = fresh_dir("tree").join("export.zip");

    let summary = export_markdown(&notes.store, &notes.files_dir, &out).unwrap();

    assert_eq!(summary, ExportSummary { spaces: 1, pages: 3, files: 0, attachments: 0, skipped: 0 });
    assert_eq!(
        zip_names(&out),
        ["Home/", "Home/Empty/", "Home/Ideas.md", "Home/Ideas/", "Home/Ideas/Child.md", "Home/Work/", "Home/Work/Plan.md"]
    );
    assert_eq!(zip_text(&out, "Home/Work/Plan.md"), "# Plan\n\nShip it\n");
}

#[test]
fn every_space_gets_its_own_folder() {
    let notes = Notes::new();
    notes.store.lock().unwrap().create_space("Work", "💼").unwrap();
    let out = fresh_dir("spaces").join("export.zip");
    export_markdown(&notes.store, &notes.files_dir, &out).unwrap();
    assert_eq!(zip_names(&out), ["Home/", "Work/"]);
}

#[test]
fn trashed_items_are_left_out_and_same_titles_are_numbered() {
    let notes = Notes::new();
    notes.page(None, "Same", "one", &[]);
    notes.page(None, "same", "two", &[]);
    let gone = notes.page(None, "Gone", "bye", &[]);
    notes.store.lock().unwrap().trash_node(gone.id).unwrap();
    let out = fresh_dir("dupes").join("export.zip");
    export_markdown(&notes.store, &notes.files_dir, &out).unwrap();
    assert_eq!(zip_names(&out), ["Home/", "Home/Same.md", "Home/same (2).md"]);
}

#[test]
fn hostile_titles_cannot_climb_out_of_the_folder() {
    let notes = Notes::new();
    notes.page(None, "../../evil", "x", &[]);
    notes.node(None, "folder", "/etc");
    let out = fresh_dir("evil").join("export.zip");
    export_markdown(&notes.store, &notes.files_dir, &out).unwrap();
    for name in zip_names(&out) {
        assert!(!name.contains("..") || name.contains("-.."), "{name}");
        assert!(!name.starts_with('/') && !name.contains("//"), "{name}");
        assert!(!name.split('/').any(|part| part == ".."), "{name}");
    }
}

#[test]
fn attachments_sit_next_to_the_page_with_relative_links() {
    let notes = Notes::new();
    let id = notes.attach("my report.pdf", b"PDFBYTES");
    notes.page(None, "Report", "see below", &[&id]);
    let out = fresh_dir("attach").join("export.zip");
    export_markdown(&notes.store, &notes.files_dir, &out).unwrap();

    assert_eq!(zip_names(&out), ["Home/", "Home/Report.md", "Home/attachments/my report.pdf"]);
    let page = zip_text(&out, "Home/Report.md");
    assert!(page.contains("](attachments/my%20report.pdf)"), "{page}");
    assert!(!page.contains("attachment:"));
    assert_eq!(zip_text(&out, "Home/attachments/my report.pdf"), "PDFBYTES");
}

#[test]
fn a_missing_attachment_keeps_its_link_and_the_export_still_works() {
    let notes = Notes::new();
    notes.page(None, "Lost", "x", &["0000000000000000000000000000000000000000000000000000000000000000"]);
    let out = fresh_dir("lost").join("export.zip");
    export_markdown(&notes.store, &notes.files_dir, &out).unwrap();
    assert_eq!(zip_names(&out), ["Home/", "Home/Lost.md"]);
}

#[test]
fn standalone_files_are_included_under_their_title() {
    let notes = Notes::new();
    let id = notes.attach("scan.png", b"PNG");
    notes.file_node(None, "Receipt", &id);
    let out = fresh_dir("files").join("export.zip");
    let summary = export_markdown(&notes.store, &notes.files_dir, &out).unwrap();
    assert_eq!(summary.files, 1);
    assert_eq!(zip_text(&out, "Home/Receipt.png"), "PNG");
}
