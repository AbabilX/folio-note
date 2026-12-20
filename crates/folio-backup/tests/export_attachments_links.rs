mod common;

use common::{Notes, fresh_dir, image_block, link_block, table_with, text_block, zip_names, zip_text};
use folio_backup::{ExportSummary, export_markdown};
use serde_json::json;

fn export(notes: &Notes, label: &str) -> (std::path::PathBuf, ExportSummary) {
    let out = fresh_dir(label).join("export.zip");
    let summary = export_markdown(&notes.store, &notes.files_dir, &out).unwrap();
    (out, summary)
}

#[test]
fn an_image_in_a_table_cell_is_exported_and_linked() {
    let notes = Notes::new();
    let id = notes.attach("small.png", b"PNGDATA");
    notes.page_with_blocks(None, "Table Lab", vec![table_with(image_block(&id, "small.png"))]);
    let (out, _) = export(&notes, "cell-image");
    assert_eq!(zip_text(&out, "Home/attachments/small.png"), "PNGDATA");
    let page = zip_text(&out, "Home/Table Lab.md");
    assert!(page.contains("](attachments/small.png)"), "{page}");
    assert!(!page.contains("attachment:"), "{page}");
}

#[test]
fn images_in_columns_and_toggles_are_exported() {
    let notes = Notes::new();
    let in_column = notes.attach("col.png", b"C");
    let in_toggle = notes.attach("tog.png", b"T");
    let columns = json!({"type": "columns", "content": [{"type": "column", "content": [image_block(&in_column, "col.png")]}]});
    let toggle = json!({"type": "details", "content": [{"type": "detailsSummary", "content": [{"type": "text", "text": "more"}]}, image_block(&in_toggle, "tog.png")]});
    notes.page_with_blocks(None, "Layouts", vec![columns, toggle]);
    let (out, _) = export(&notes, "layout-images");
    assert_eq!(zip_text(&out, "Home/attachments/col.png"), "C");
    assert_eq!(zip_text(&out, "Home/attachments/tog.png"), "T");
}

#[test]
fn the_summary_counts_every_written_attachment_copy_once() {
    let notes = Notes::new();
    let id = notes.attach("a.png", b"A");
    notes.page_with_blocks(None, "One", vec![image_block(&id, "a.png")]);
    notes.page_with_blocks(None, "Two", vec![image_block(&id, "a.png")]);
    let standalone = notes.attach("scan.pdf", b"S");
    notes.file_node(None, "Scan", &standalone);
    let (_, summary) = export(&notes, "counts");
    assert_eq!(summary, ExportSummary { spaces: 1, pages: 2, files: 1, attachments: 1, skipped: 0 });
}

#[test]
fn page_links_become_relative_markdown_paths() {
    let notes = Notes::new();
    let folder = notes.node(None, "folder", "Work");
    let plan = notes.page_with_blocks(Some(folder.id), "Plan", vec![text_block("x")]);
    let spaced = notes.page_with_blocks(None, "My Notes", vec![text_block("y")]);
    notes.page_with_blocks(None, "Index", vec![link_block("the plan", plan.id), link_block("mine", spaced.id)]);
    let (out, _) = export(&notes, "links");
    let index = zip_text(&out, "Home/Index.md");
    assert!(index.contains("[the plan](Work/Plan.md)"), "{index}");
    assert!(index.contains("[mine](My%20Notes.md)"), "{index}");
    assert!(!index.contains("folio://"), "{index}");
}

#[test]
fn links_climb_out_of_folders_and_cross_spaces() {
    let notes = Notes::new();
    let top = notes.page_with_blocks(None, "Top", vec![text_block("t")]);
    let folder = notes.node(None, "folder", "Work");
    notes.page_with_blocks(Some(folder.id), "Deep", vec![link_block("up", top.id)]);
    let other = notes.store.lock().unwrap().create_space("Side", "S").unwrap();
    let far = notes.store.lock().unwrap().create_node(other.id, None, "page", "Far", None).unwrap();
    notes.page_with_blocks(None, "Home link", vec![link_block("far", far.id)]);
    let (out, _) = export(&notes, "climb");
    assert!(zip_text(&out, "Home/Work/Deep.md").contains("[up](../Top.md)"));
    assert!(zip_text(&out, "Home/Home link.md").contains("[far](../Side/Far.md)"));
}

#[test]
fn a_link_to_a_page_that_was_not_exported_keeps_only_its_text() {
    let notes = Notes::new();
    let gone = notes.page_with_blocks(None, "Gone", vec![text_block("bye")]);
    notes.store.lock().unwrap().trash_node(gone.id).unwrap();
    notes.page_with_blocks(None, "Index", vec![link_block("old page", gone.id), link_block("missing", 99_999)]);
    let (out, _) = export(&notes, "dangling");
    let index = zip_text(&out, "Home/Index.md");
    assert!(index.contains("old page") && index.contains("missing"), "{index}");
    assert!(!index.contains("folio://") && !index.contains("]("), "{index}");
}

#[test]
fn nested_child_pages_get_their_real_folder_in_links() {
    let notes = Notes::new();
    let parent = notes.page_with_blocks(None, "Parent", vec![text_block("p")]);
    let child = notes.page_with_blocks(Some(parent.id), "Child", vec![text_block("c")]);
    notes.page_with_blocks(None, "Index", vec![link_block("kid", child.id)]);
    let (out, _) = export(&notes, "nested");
    assert!(zip_names(&out).contains(&"Home/Parent/Child.md".to_string()));
    assert!(zip_text(&out, "Home/Index.md").contains("[kid](Parent/Child.md)"));
}

#[test]
fn export_all_writes_images_as_pictures_and_other_files_as_links() {
    let notes = Notes::new();
    let picture = notes.attach("sun set.webp", b"W");
    let report = notes.attach("report.pdf", b"P");
    notes.page_with_blocks(None, "Gallery", vec![image_block(&picture, "sun set.webp"), image_block(&report, "report.pdf")]);
    let (out, _) = export(&notes, "pictures");
    let page = zip_text(&out, "Home/Gallery.md");
    assert!(page.contains("![sun set.webp](attachments/sun%20set.webp)"), "{page}");
    assert!(page.contains("[📎 report.pdf](attachments/report.pdf)"), "{page}");
}
