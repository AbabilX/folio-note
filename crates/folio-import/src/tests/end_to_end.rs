use super::fixture::{TempDir, temp_dir, write_files, write_zip};
use crate::{ImportTarget, import_path};
use folio_store::{Node, Store};
use std::sync::Mutex;

const PNG: &[u8] = b"\x89PNG\r\n\x1a\nfakepng";

fn new_store(dir: &TempDir) -> Mutex<Store> {
    Mutex::new(Store::open(&dir.0.join("folio.db")).unwrap())
}

fn new_space(name: &str) -> ImportTarget {
    ImportTarget { space_id: None, new_space_name: name.to_string() }
}

fn find<'a>(nodes: &'a [Node], title: &str) -> &'a Node {
    nodes.iter().find(|node| node.title == title).unwrap_or_else(|| panic!("no {title}"))
}

#[test]
fn imports_an_obsidian_vault_into_a_new_space() {
    let dir = temp_dir("vault");
    let vault = dir.0.join("Vault");
    write_files(&vault, &[
        (".obsidian/app.json", b"{}"),
        ("Home.md", b"---\ntags: [x]\n---\n# Welcome\nSee [[Projects/Plan|the plan]] and [[Missing]].\n\n![[pic.png]]\n\n[doc](files/report.pdf)\n"),
        ("Projects/Plan.md", b"Back to [[Home]]"),
        ("pic.png", PNG),
        ("files/report.pdf", b"%PDF-1.4"),
        ("files/unused.csv", b"a,b"),
    ]);
    let store = new_store(&dir);
    let summary = import_path(&store, &dir.0.join("files"), &vault, &new_space("Vault"), &mut |_| {}).unwrap();
    assert_eq!((summary.pages, summary.files, summary.links_resolved, summary.links_unresolved), (2, 3, 4, 1));
    let store = store.lock().unwrap();
    assert_eq!(store.get_space(summary.space_id).unwrap().name, "Vault");
    let nodes = store.list_nodes(summary.space_id).unwrap();
    let home = find(&nodes, "Welcome");
    let plan = find(&nodes, "Plan");
    assert_eq!(plan.parent_id, Some(find(&nodes, "Projects").id));
    assert_eq!(find(&nodes, "unused.csv").parent_id, Some(find(&nodes, "files").id));
    assert!(nodes.iter().all(|node| node.title != "pic.png" && node.title != "report.pdf"));
    let body = store.get_page(home.id).unwrap().content;
    assert!(body.contains(&format!("folio://page/{}", plan.id)));
    assert!(body.contains("\"type\":\"attachment\""));
    assert!(body.contains("tags: [x]"));
    assert!(body.contains("[[Missing]]"));
    let back = store.get_page(plan.id).unwrap().content;
    assert!(back.contains(&format!("folio://page/{}", home.id)));
}

#[test]
fn imports_a_notion_zip_with_id_suffixes() {
    let dir = temp_dir("notion");
    let id = "1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d";
    let zip = dir.0.join("Export.zip");
    let plan_md = format!("# Plan\n\nSee [Task](Plan%20{id}/Task%20{id}.md)");
    write_zip(&zip, &[
        (&format!("Plan {id}.md"), plan_md.as_bytes()),
        (&format!("Plan {id}/Task {id}.md"), b"# Task\nDo it"),
    ]);
    let store = new_store(&dir);
    let summary = import_path(&store, &dir.0.join("files"), &zip, &new_space("Export"), &mut |_| {}).unwrap();
    assert_eq!((summary.pages, summary.links_resolved), (2, 1));
    let store = store.lock().unwrap();
    let nodes = store.list_nodes(summary.space_id).unwrap();
    let task = find(&nodes, "Task");
    assert_eq!(task.parent_id, Some(find(&nodes, "Plan").id));
    let body = store.get_page(find(&nodes, "Plan").id).unwrap().content;
    assert!(body.contains(&format!("folio://page/{}", task.id)));
}

#[test]
fn imports_a_single_markdown_file_into_an_existing_space() {
    let dir = temp_dir("single");
    write_files(&dir.0, &[("note.md", b"Just text")]);
    let store = new_store(&dir);
    let space_id = store.lock().unwrap().list_spaces().unwrap()[0].id;
    let target = ImportTarget { space_id: Some(space_id), new_space_name: String::new() };
    let summary = import_path(&store, &dir.0.join("files"), &dir.0.join("note.md"), &target, &mut |_| {}).unwrap();
    assert_eq!((summary.space_id, summary.pages), (space_id, 1));
    let nodes = store.lock().unwrap().list_nodes(space_id).unwrap();
    assert!(nodes.iter().any(|node| node.title == "note"));
}

#[test]
fn a_failed_import_trashes_what_it_made() {
    let dir = temp_dir("fail");
    let vault = dir.0.join("Vault");
    write_files(&vault, &[("a.md", b"![[pic.png]]"), ("pic.png", PNG)]);
    let blocked_files_dir = dir.0.join("not-a-folder");
    std::fs::write(&blocked_files_dir, b"x").unwrap();
    let store = new_store(&dir);
    let space_id = store.lock().unwrap().list_spaces().unwrap()[0].id;
    let target = ImportTarget { space_id: Some(space_id), new_space_name: String::new() };
    assert!(import_path(&store, &blocked_files_dir, &vault, &target, &mut |_| {}).is_err());
    let store = store.lock().unwrap();
    assert!(store.list_nodes(space_id).unwrap().is_empty());
    assert!(!store.list_trash(space_id).unwrap().is_empty());
}

#[test]
fn a_failed_import_into_a_new_space_removes_that_space() {
    let dir = temp_dir("failspace");
    let vault = dir.0.join("Vault");
    write_files(&vault, &[("a.md", b"![[pic.png]]"), ("pic.png", PNG)]);
    let blocked_files_dir = dir.0.join("not-a-folder");
    std::fs::write(&blocked_files_dir, b"x").unwrap();
    let store = new_store(&dir);
    let before = store.lock().unwrap().list_spaces().unwrap().len();
    assert!(import_path(&store, &blocked_files_dir, &vault, &new_space("Vault"), &mut |_| {}).is_err());
    assert_eq!(store.lock().unwrap().list_spaces().unwrap().len(), before);
}

#[test]
fn a_huge_markdown_file_becomes_an_empty_page_and_counts_as_skipped() {
    let dir = temp_dir("huge");
    let vault = dir.0.join("Vault");
    let huge = "word ".repeat(1_100_000);
    write_files(&vault, &[("big.md", huge.as_bytes()), ("small.md", b"ok")]);
    let store = new_store(&dir);
    let summary = import_path(&store, &dir.0.join("files"), &vault, &new_space("Vault"), &mut |_| {}).unwrap();
    assert_eq!((summary.pages, summary.skipped), (2, 1));
    let store = store.lock().unwrap();
    let nodes = store.list_nodes(summary.space_id).unwrap();
    assert_eq!(store.get_page(find(&nodes, "big").id).unwrap().content, "");
}

#[test]
fn a_notion_database_csv_loses_its_id_in_the_file_title() {
    let dir = temp_dir("notion-csv");
    let id = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
    let zip = dir.0.join("Export.zip");
    write_zip(&zip, &[(&format!("Wiki {id}.md"), b"# Wiki"), (&format!("Wiki {id}/Tasks {id}.csv"), b"a,b")]);
    let store = new_store(&dir);
    let summary = import_path(&store, &dir.0.join("files"), &zip, &new_space("Export"), &mut |_| {}).unwrap();
    let nodes = store.lock().unwrap().list_nodes(summary.space_id).unwrap();
    assert_eq!(find(&nodes, "Tasks.csv").kind, "file");
}

#[test]
fn a_folder_left_empty_by_inline_images_is_not_created() {
    let dir = temp_dir("empty-assets");
    let vault = dir.0.join("Vault");
    write_files(&vault, &[
        ("Home.md", b"![[pic.png]] ![[deep/er/other.png]]"),
        ("assets/pic.png", PNG),
        ("deep/er/other.png", PNG),
        ("kept/unused.csv", b"a,b"),
    ]);
    let store = new_store(&dir);
    let summary = import_path(&store, &dir.0.join("files"), &vault, &new_space("Vault"), &mut |_| {}).unwrap();
    let nodes = store.lock().unwrap().list_nodes(summary.space_id).unwrap();
    let titles: Vec<&str> = nodes.iter().map(|node| node.title.as_str()).collect();
    assert!(!titles.contains(&"assets") && !titles.contains(&"deep") && !titles.contains(&"er"), "{titles:?}");
    assert!(titles.contains(&"kept") && titles.contains(&"unused.csv"), "{titles:?}");
}
