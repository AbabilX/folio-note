use super::{first_space, new_store};
use crate::Store;

fn page(store: &Store) -> i64 {
    store.create_node(first_space(store), None, "page", "Plan", None).unwrap().id
}

fn age_versions(store: &Store, page_id: i64, minutes: i64) {
    store
        .conn
        .execute(
            "UPDATE page_versions SET created_at = created_at - ?1 WHERE page_id = ?2",
            [minutes * 60_000, page_id],
        )
        .unwrap();
}

#[test]
fn saves_keep_one_version_every_ten_minutes() {
    let store = new_store();
    let id = page(&store);
    store.save_page(id, "one").unwrap();
    store.save_page(id, "two").unwrap();
    assert_eq!(store.list_versions(id).unwrap().len(), 1);
    age_versions(&store, id, 11);
    store.save_page(id, "three").unwrap();
    let versions = store.list_versions(id).unwrap();
    assert_eq!(versions.len(), 2);
    assert_eq!(store.get_version(versions[0].id).unwrap().content, "three");
    assert_eq!(versions[0].source, "you");
}

#[test]
fn an_agent_write_keeps_the_page_before_and_after() {
    let store = new_store();
    let id = page(&store);
    store.save_page(id, "mine").unwrap();
    age_versions(&store, id, 1);
    store.save_page(id, "mine, edited").unwrap();
    store.save_page_by_agent(id, "agent text").unwrap();
    let versions = store.list_versions(id).unwrap();
    let sources: Vec<&str> = versions.iter().map(|version| version.source.as_str()).collect();
    assert_eq!(sources, vec!["agent", "you", "you"]);
    assert_eq!(store.get_version(versions[1].id).unwrap().content, "mine, edited");
}

#[test]
fn keeps_the_newest_hundred_versions() {
    let store = new_store();
    let id = page(&store);
    for number in 0..120 {
        store.save_page_by_agent(id, &format!("text {number}")).unwrap();
    }
    let versions = store.list_versions(id).unwrap();
    assert_eq!(versions.len(), 100);
    assert_eq!(store.get_version(versions[0].id).unwrap().content, "text 119");
}

#[test]
fn restore_brings_back_a_version_and_keeps_the_current_one() {
    let store = new_store();
    let id = page(&store);
    store.save_page(id, "first").unwrap();
    let first = store.list_versions(id).unwrap()[0].id;
    age_versions(&store, id, 1);
    store.save_page(id, "second").unwrap();
    let restored = store.restore_version(first).unwrap();
    assert_eq!(restored.content, "first");
    assert_eq!(store.get_page(id).unwrap().content, "first");
    let contents: Vec<String> = store
        .list_versions(id)
        .unwrap()
        .iter()
        .map(|version| store.get_version(version.id).unwrap().content)
        .collect();
    assert!(contents.contains(&"second".to_string()), "{contents:?}");
}

#[test]
fn restore_is_refused_on_a_locked_page() {
    let store = new_store();
    let id = page(&store);
    store.save_page(id, "first").unwrap();
    let first = store.list_versions(id).unwrap()[0].id;
    store.set_locked(id, true).unwrap();
    assert!(store.restore_version(first).is_err());
}

#[test]
fn an_empty_page_has_no_versions() {
    let store = new_store();
    let id = page(&store);
    store.save_page(id, "").unwrap();
    assert!(store.list_versions(id).unwrap().is_empty());
}
