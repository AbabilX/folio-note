use super::{first_space, new_store};

#[test]
fn everything_in_one_write_is_kept_together() {
    let store = new_store();
    let space = first_space(&store);
    let id = store
        .in_one_write(|| {
            let database = store.create_database(space, None, "Plan")?;
            store.add_database_field(database.id, "Owner", "text")?;
            Ok(database.id)
        })
        .unwrap();
    assert_eq!(store.get_database(id).unwrap().fields.len(), 1);
}

#[test]
fn a_failure_takes_back_every_step_even_committed_inner_ones() {
    let store = new_store();
    let space = first_space(&store);
    let before = store.list_nodes(space).unwrap().len();
    let outcome: crate::Result<()> = store.in_one_write(|| {
        store.create_database(space, None, "Plan")?;
        Err("stop".to_string())
    });
    assert_eq!(outcome.unwrap_err(), "stop");
    assert_eq!(store.list_nodes(space).unwrap().len(), before);
    assert!(store.conn.is_autocommit());
}

#[test]
fn a_refused_inner_write_leaves_the_outer_one_usable() {
    let store = new_store();
    let space = first_space(&store);
    let fields = store
        .in_one_write(|| {
            let database = store.create_database(space, None, "Plan")?;
            assert!(store.add_database_field(database.id, "", "text").is_err());
            store.add_database_field(database.id, "Owner", "text")?;
            Ok(store.get_database(database.id)?.fields.len())
        })
        .unwrap();
    assert_eq!(fields, 1);
}
