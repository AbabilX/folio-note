use super::new_store;

#[test]
fn seeds_only_home() {
    let store = new_store();
    let spaces = store.list_spaces().unwrap();
    let names: Vec<&str> = spaces.iter().map(|s| s.name.as_str()).collect();
    assert_eq!(names, vec!["Home"]);
    assert_eq!(spaces[0].icon, "🏠");
}

#[test]
fn creates_space_at_the_end() {
    let store = new_store();
    let space = store.create_space("  Study  ", "📚").unwrap();
    assert_eq!(space.name, "Study");
    assert_eq!(store.list_spaces().unwrap().last().unwrap().id, space.id);
}

#[test]
fn refuses_empty_space_name() {
    let store = new_store();
    assert!(store.create_space("   ", "x").is_err());
}

#[test]
fn cuts_long_space_name_and_icon() {
    let store = new_store();
    let space = store.create_space(&"a".repeat(50), &"b".repeat(20)).unwrap();
    assert_eq!(space.name.chars().count(), 40);
    assert_eq!(space.icon.chars().count(), 16);
}

#[test]
fn updates_space() {
    let store = new_store();
    let id = store.list_spaces().unwrap()[0].id;
    let space = store.update_space(id, "House", "🏡").unwrap();
    assert_eq!(space.name, "House");
    assert_eq!(space.icon, "🏡");
}

#[test]
fn refuses_deleting_last_space() {
    let store = new_store();
    let work = store.create_space("Work", "💼").unwrap();
    let spaces = store.list_spaces().unwrap();
    store.delete_space(spaces[0].id).unwrap();
    assert!(store.delete_space(work.id).is_err());
    assert_eq!(store.list_spaces().unwrap().len(), 1);
}

#[test]
fn deleting_space_deletes_its_nodes() {
    let store = new_store();
    store.create_space("Work", "💼").unwrap();
    let space = store.list_spaces().unwrap()[0].id;
    store.create_node(space, None, "page", "Hello", None).unwrap();
    store.delete_space(space).unwrap();
    assert!(store.list_nodes(space).unwrap().is_empty());
}
