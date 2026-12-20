use super::{first_space, new_store};

#[test]
fn set_node_icon_takes_emoji_gallery_or_nothing() {
    let store = new_store();
    let id = store.create_node(first_space(&store), None, "page", "P", None).unwrap().id;
    assert_eq!(store.set_node_icon(id, " 🌱 ").unwrap().icon, "🌱");
    assert_eq!(store.set_node_icon(id, "hi:Rocket01:blue").unwrap().icon, "hi:Rocket01:blue");
    assert_eq!(store.set_node_icon(id, "").unwrap().icon, "");
    assert_eq!(store.get_node(id).unwrap().title, "P");
}

#[test]
fn set_node_icon_refuses_anything_else() {
    let store = new_store();
    let id = store.create_node(first_space(&store), None, "page", "P", None).unwrap().id;
    for bad in ["hi:Nope:blue", "hi:Rocket01", "img:abc", "hello", "<b>", "a🌱", "🌱\n🌱", "x".repeat(40).as_str(), "🌱🌱🌱🌱🌱🌱🌱🌱🌱🌱🌱🌱🌱🌱🌱🌱🌱", "\u{202e}🌱"] {
        assert!(store.set_node_icon(id, bad).is_err(), "accepted {bad:?}");
    }
    assert_eq!(store.get_node(id).unwrap().icon, "");
}

#[test]
fn set_node_icon_respects_locked_and_trashed_items() {
    let store = new_store();
    let id = store.create_node(first_space(&store), None, "page", "P", None).unwrap().id;
    store.set_locked(id, true).unwrap();
    assert!(store.set_node_icon(id, "🌱").is_err());
    store.set_locked(id, false).unwrap();
    store.trash_node(id).unwrap();
    assert!(store.set_node_icon(id, "🌱").is_err());
}

#[test]
fn add_space_validates_and_caps_the_count() {
    let store = new_store();
    assert_eq!(store.add_space(" Work ", "💼").unwrap().name, "Work");
    assert!(store.add_space("  ", "💼").is_err());
    assert!(store.add_space("Bad", "hi:Rocket01:blue").is_err());
    assert!(store.add_space("Bad", "<script>").is_err());
    for number in store.list_spaces().unwrap().len()..crate::MAX_SPACES {
        store.add_space(&format!("S{number}"), "").unwrap();
    }
    assert!(store.add_space("One too many", "").unwrap_err().contains("at most"));
}

#[test]
fn rename_space_keeps_the_icon_unless_given() {
    let store = new_store();
    let home = first_space(&store);
    assert_eq!(store.rename_space(home, "House", None).unwrap().icon, "🏠");
    let changed = store.rename_space(home, "House", Some("🏡")).unwrap();
    assert_eq!((changed.name.as_str(), changed.icon.as_str()), ("House", "🏡"));
    assert!(store.rename_space(home, "", None).is_err());
    assert!(store.rename_space(home, "House", Some("hello")).is_err());
    assert!(store.rename_space(9999, "X", None).is_err());
}

#[test]
fn recent_nodes_lists_newest_first_without_folders() {
    let store = new_store();
    let space = first_space(&store);
    let first = store.create_node(space, None, "page", "First", None).unwrap().id;
    let second = store.create_node(space, None, "page", "Second", None).unwrap().id;
    store.create_node(space, None, "folder", "Dir", None).unwrap();
    store.save_page(first, "{}").unwrap();
    let ids: Vec<i64> = store.recent_nodes(Some(space), 0, 10).unwrap().iter().map(|n| n.id).collect();
    assert_eq!(ids.len(), 2);
    assert!(ids.contains(&first) && ids.contains(&second));
    assert_eq!(store.recent_nodes(Some(space), 0, 1).unwrap().len(), 1);
    assert!(store.recent_nodes(Some(space), i64::MAX, 10).unwrap().is_empty());
    assert!(store.recent_nodes(Some(9999), 0, 10).unwrap().is_empty());
    store.trash_node(second).unwrap();
    assert_eq!(store.recent_nodes(None, 0, 10).unwrap().len(), 1);
}
