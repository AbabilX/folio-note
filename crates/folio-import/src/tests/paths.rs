use crate::paths::{PathCheck, check_path, join_relative, percent_decode};

#[test]
fn refuses_zip_slip_and_absolute_paths() {
    for bad in ["../evil.md", "a/../../evil.md", "/etc/passwd", "C:/x.md", "a\\..\\b.md", "a/b\0.md", "a/../b.md"] {
        assert_eq!(check_path(bad), PathCheck::Bad, "{bad}");
    }
}

#[test]
fn skips_hidden_folders_and_files() {
    for hidden in [".obsidian/app.json", ".git/HEAD", "notes/.trash/old.md", ".DS_Store", "__MACOSX/a.md"] {
        assert_eq!(check_path(hidden), PathCheck::Hidden, "{hidden}");
    }
}

#[test]
fn keeps_normal_paths_tidy() {
    assert_eq!(check_path("Vault/notes//a.md"), PathCheck::Ok("Vault/notes/a.md".into()));
    assert_eq!(check_path("./a.md"), PathCheck::Ok("a.md".into()));
}

#[test]
fn joins_relative_links_inside_the_import() {
    assert_eq!(join_relative("a/b", "../c/d.md"), Some("a/c/d.md".into()));
    assert_eq!(join_relative("", "x.png"), Some("x.png".into()));
    assert_eq!(join_relative("a", "../../x.png"), None);
    assert_eq!(percent_decode("Other%20Page%20%C3%A9.md"), "Other Page é.md");
    assert_eq!(percent_decode("100%"), "100%");
}

#[test]
fn refuses_absurdly_deep_paths() {
    let deep = "a/".repeat(200) + "x.md";
    assert_eq!(check_path(&deep), PathCheck::Bad);
    let fine = "a/".repeat(30) + "x.md";
    assert!(matches!(check_path(&fine), PathCheck::Ok(_)));
}
