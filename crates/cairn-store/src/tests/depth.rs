use super::{first_space, new_store};
use crate::Store;

fn chain(store: &Store, space: i64, levels: usize) -> Vec<i64> {
    let mut ids = Vec::new();
    for level in 0..levels {
        let parent = ids.last().copied();
        ids.push(store.create_node(space, parent, "page", &format!("Level {}", level + 1), None).unwrap().id);
    }
    ids
}

#[test]
fn pages_nest_eight_levels_deep() {
    let store = new_store();
    let space = first_space(&store);
    let ids = chain(&store, space, 8);
    let error = store.create_node(space, Some(ids[7]), "page", "Too deep", None).unwrap_err();
    assert_eq!(error, "Pages can be nested 8 levels deep at most");
}

#[test]
fn a_move_cannot_push_the_deepest_child_past_the_limit() {
    let store = new_store();
    let space = first_space(&store);
    let deep = chain(&store, space, 6);
    let branch = chain(&store, space, 3);
    assert!(store.move_node(branch[0], Some(deep[5]), 0).is_err());
    assert!(store.move_node(branch[0], Some(deep[4]), 0).is_ok());
}

#[test]
fn a_move_of_a_leaf_to_the_last_level_is_allowed() {
    let store = new_store();
    let space = first_space(&store);
    let deep = chain(&store, space, 7);
    let leaf = store.create_node(space, None, "page", "Leaf", None).unwrap();
    assert!(store.move_node(leaf.id, Some(deep[6]), 0).is_ok());
}

#[test]
fn duplicate_refuses_a_subtree_that_is_already_too_deep() {
    let store = new_store();
    let space = first_space(&store);
    let ids = chain(&store, space, 8);
    store.conn.execute("INSERT INTO nodes (space_id, parent_id, kind, title, position, updated_at) VALUES (?1, ?2, 'page', 'Old deep', 0, 0)", [space, ids[7]]).unwrap();
    assert!(store.duplicate_node(ids[1]).is_err());
    assert!(store.duplicate_node(ids[7]).is_err());
    assert!(store.list_nodes(space).unwrap().len() == 9);
}

#[test]
fn existing_deeper_data_still_loads() {
    let store = new_store();
    let space = first_space(&store);
    let ids = chain(&store, space, 8);
    store.conn.execute("INSERT INTO nodes (space_id, parent_id, kind, title, position, updated_at) VALUES (?1, ?2, 'page', 'Level 9', 0, 0)", [space, ids[7]]).unwrap();
    assert_eq!(store.list_nodes(space).unwrap().len(), 9);
}

#[test]
fn restore_goes_to_the_top_level_when_the_old_place_is_too_deep() {
    let store = new_store();
    let space = first_space(&store);
    let deep = chain(&store, space, 5);
    let branch = chain(&store, space, 3);
    store.move_node(branch[0], Some(deep[4]), 0).unwrap();
    store.trash_node(branch[0]).unwrap();
    store.move_node(deep[0], Some(store.create_node(space, None, "folder", "Box", None).unwrap().id), 0).unwrap();
    assert_eq!(store.restore_node(branch[0]).unwrap().parent_id, None);
}
