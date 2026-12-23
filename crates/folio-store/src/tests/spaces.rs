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

fn space_names(store: &crate::Store) -> Vec<String> {
    store.list_spaces().unwrap().into_iter().map(|space| space.name).collect()
}

fn store_with_three_spaces() -> (crate::Store, i64, i64, i64) {
    let store = new_store();
    let home = store.list_spaces().unwrap()[0].id;
    let work = store.create_space("Work", "💼").unwrap().id;
    let study = store.create_space("Study", "📚").unwrap().id;
    (store, home, work, study)
}

#[test]
fn moves_space_to_the_front() {
    let (store, _, _, study) = store_with_three_spaces();
    store.move_space(study, 0).unwrap();
    assert_eq!(space_names(&store), vec!["Study", "Home", "Work"]);
}

#[test]
fn moves_space_to_the_middle() {
    let (store, home, _, _) = store_with_three_spaces();
    store.move_space(home, 1).unwrap();
    assert_eq!(space_names(&store), vec!["Work", "Home", "Study"]);
}

#[test]
fn rewrites_positions_without_gaps() {
    let (store, _, work, _) = store_with_three_spaces();
    store.delete_space(work).unwrap();
    store.move_space(store.list_spaces().unwrap()[1].id, 0).unwrap();
    let positions: Vec<i64> = store.list_spaces().unwrap().iter().map(|space| space.position).collect();
    assert_eq!(positions, vec![0, 1]);
}

#[test]
fn clamps_an_index_past_the_end() {
    let (store, home, _, _) = store_with_three_spaces();
    store.move_space(home, 99).unwrap();
    assert_eq!(space_names(&store), vec!["Work", "Study", "Home"]);
}

#[test]
fn clamps_a_negative_index_to_the_front() {
    let (store, _, _, study) = store_with_three_spaces();
    store.move_space(study, -5).unwrap();
    assert_eq!(space_names(&store), vec!["Study", "Home", "Work"]);
}

#[test]
fn refuses_moving_an_unknown_space() {
    let (store, _, _, _) = store_with_three_spaces();
    assert!(store.move_space(9999, 0).is_err());
    assert_eq!(space_names(&store), vec!["Home", "Work", "Study"]);
}
