use super::{first_space, new_store};

fn new_page(store: &crate::Store) -> i64 {
    store.create_node(first_space(store), None, "page", "Page", None).unwrap().id
}

#[test]
fn saves_a_gallery_icon() {
    let store = new_store();
    let id = new_page(&store);
    let renamed = store.rename_node(id, "Page", "hi:Rocket01:purple").unwrap();
    assert_eq!(renamed.icon, "hi:Rocket01:purple");
}

#[test]
fn folders_take_gallery_icons_too() {
    let store = new_store();
    let folder = store.create_node(first_space(&store), None, "folder", "F", None).unwrap();
    let renamed = store.rename_node(folder.id, "F", "hi:Folder02:teal").unwrap();
    assert_eq!(renamed.icon, "hi:Folder02:teal");
}

#[test]
fn rejects_an_icon_outside_the_gallery() {
    let store = new_store();
    let id = new_page(&store);
    assert!(store.rename_node(id, "Page", "hi:NotAnIcon:blue").is_err());
    assert!(store.rename_node(id, "Page", "hi:Rocket01:black").is_err());
    assert!(store.rename_node(id, "Page", "hi:Rocket01").is_err());
    assert!(store.rename_node(id, "Page", "hi:Rocket01:blue:extra").is_err());
    assert!(store.rename_node(id, "Page", "hi:rocket01:blue").is_err());
    assert_eq!(store.get_node(id).unwrap().icon, "");
}

#[test]
fn emoji_icons_keep_their_old_rules() {
    let store = new_store();
    let id = new_page(&store);
    assert_eq!(store.rename_node(id, "Page", " 🌱 ").unwrap().icon, "🌱");
    let long = "x".repeat(40);
    assert_eq!(store.rename_node(id, "Page", &long).unwrap().icon.chars().count(), 16);
    assert_eq!(store.rename_node(id, "Page", "").unwrap().icon, "");
}

#[test]
fn gallery_lists_have_no_duplicates() {
    let names = crate::icon_gallery::ICON_NAMES;
    let unique: std::collections::HashSet<_> = names.iter().collect();
    assert_eq!(unique.len(), names.len());
    assert!(names.len() >= 60);
    assert_eq!(crate::icon_gallery::ICON_COLORS.len(), 10);
}

fn saved_file(store: &crate::Store, name: &str, bytes: &[u8]) -> String {
    let dir = super::temp_dir();
    store.save_attachment(bytes, name, "application/octet-stream", &dir).unwrap().id
}

#[test]
fn saves_an_uploaded_image_icon() {
    let store = new_store();
    let id = new_page(&store);
    let image = saved_file(&store, "logo.png", b"png bytes");
    let value = format!("img:{image}");
    assert_eq!(store.rename_node(id, "Page", &value).unwrap().icon, value);
}

#[test]
fn rejects_image_icons_that_are_not_stored_images() {
    let store = new_store();
    let id = new_page(&store);
    let missing = format!("img:{}", "a".repeat(64));
    let svg = format!("img:{}", saved_file(&store, "x.svg", b"<svg/>"));
    let pdf = format!("img:{}", saved_file(&store, "x.pdf", b"pdf"));
    for value in [missing.as_str(), &svg, &pdf, "img:", "img:../../etc", "img:ABC"] {
        assert!(store.rename_node(id, "Page", value).is_err(), "{value}");
    }
    let upper = format!("img:{}", "A".repeat(64));
    assert!(store.rename_node(id, "Page", &upper).is_err());
    assert_eq!(store.get_node(id).unwrap().icon, "");
}
