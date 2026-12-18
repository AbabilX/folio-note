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
