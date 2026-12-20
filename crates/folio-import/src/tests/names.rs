use crate::names::{clean_name, page_title};

#[test]
fn strips_notion_hex_id_from_names() {
    assert_eq!(clean_name("Project plan 1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d"), "Project plan");
    assert_eq!(clean_name("Project plan 1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d.md"), "Project plan");
    assert_eq!(clean_name("Notes.md"), "Notes");
    assert_eq!(clean_name("Budget 2024"), "Budget 2024");
    assert_eq!(clean_name("abc 1a2b3c"), "abc 1a2b3c");
    assert_eq!(clean_name("1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d"), "1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d");
}

#[test]
fn title_comes_from_a_leading_heading() {
    let (title, body) = page_title("\n# Hello world\n\nText", "file name");
    assert_eq!(title, "Hello world");
    assert_eq!(body.trim(), "Text");
}

#[test]
fn title_falls_back_to_the_file_name() {
    let (title, body) = page_title("Intro\n# Later heading", "My note");
    assert_eq!(title, "My note");
    assert!(body.contains("# Later heading"));
    let (title, _) = page_title("## Sub heading", "Other");
    assert_eq!(title, "Other");
}
