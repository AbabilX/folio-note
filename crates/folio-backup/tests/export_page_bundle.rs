mod common;

use common::{Notes, fresh_dir, zip_names, zip_text};
use folio_backup::export_page_bundle;

#[test]
fn a_page_and_the_files_it_uses_are_bundled_with_relative_links() {
    let notes = Notes::new();
    let image = notes.attach("small.png", b"PNGDATA");
    let report = notes.attach("my report.pdf", b"PDF");
    let markdown = format!("# Lab\n\n| h |\n| --- |\n| [📎 small.png](attachment:{image}#w=80) |\n\n[📎 my report.pdf](attachment:{report})\n");
    let out = fresh_dir("bundle").join("Lab.zip");

    let copied = export_page_bundle(&notes.store, &notes.files_dir, "Lab", &markdown, &out).unwrap();

    assert_eq!(copied, 2);
    let names = zip_names(&out);
    for wanted in ["Lab/Lab.md", "Lab/attachments/my report.pdf", "Lab/attachments/small.png"] {
        assert!(names.contains(&wanted.to_string()), "{names:?}");
    }
    let page = zip_text(&out, "Lab/Lab.md");
    assert!(page.contains("](attachments/small.png)"), "{page}");
    assert!(page.contains("](attachments/my%20report.pdf)"), "{page}");
    assert!(!page.contains("attachment:"), "{page}");
    assert_eq!(zip_text(&out, "Lab/attachments/small.png"), "PNGDATA");
}

#[test]
fn a_title_with_slashes_cannot_leave_the_bundle_folder() {
    let notes = Notes::new();
    let out = fresh_dir("bundle-evil").join("x.zip");
    export_page_bundle(&notes.store, &notes.files_dir, "../../evil", "text", &out).unwrap();
    for name in zip_names(&out) {
        assert!(!name.split('/').any(|part| part == ".."), "{name}");
        assert!(!name.starts_with('/'), "{name}");
    }
}

#[test]
fn an_unknown_attachment_keeps_its_link() {
    let notes = Notes::new();
    let out = fresh_dir("bundle-lost").join("x.zip");
    let copied = export_page_bundle(&notes.store, &notes.files_dir, "P", "[a](attachment:nope)", &out).unwrap();
    assert_eq!(copied, 0);
    assert_eq!(zip_text(&out, "P/P.md"), "[a](attachment:nope)");
}

#[test]
fn a_single_page_export_writes_images_as_pictures_and_files_as_links() {
    let notes = Notes::new();
    let image = notes.attach("small.png", b"PNGDATA");
    let report = notes.attach("my report.pdf", b"PDF");
    let markdown = format!("[📎 small.png](attachment:{image}#w=80 \"A caption\")\n\n[📎 my report.pdf](attachment:{report})\n");
    let out = fresh_dir("bundle-pictures").join("Lab.zip");
    export_page_bundle(&notes.store, &notes.files_dir, "Lab", &markdown, &out).unwrap();
    let page = zip_text(&out, "Lab/Lab.md");
    assert!(page.contains("![A caption](attachments/small.png)"), "{page}");
    assert!(page.contains("[📎 my report.pdf](attachments/my%20report.pdf)"), "{page}");
}
