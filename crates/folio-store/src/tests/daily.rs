use super::{first_space, new_store};
use crate::calendar::Moment;

fn on(date: &str) -> Moment<'_> {
    Moment::checked(date, "08:30").unwrap()
}

#[test]
fn the_first_call_makes_the_journal_folder_and_todays_page() {
    let store = new_store();
    let space = first_space(&store);
    let note = store.open_daily_note(space, &on("2026-12-20")).unwrap();
    assert!(note.created);
    assert_eq!((note.node.title.as_str(), note.node.kind.as_str()), ("2026-12-20", "page"));
    let journal = store.list_nodes(space).unwrap().into_iter().find(|node| node.title == "Journal").unwrap();
    assert_eq!((journal.kind.as_str(), journal.parent_id), ("folder", None));
    assert_eq!(note.node.parent_id, Some(journal.id));
}

#[test]
fn opening_the_same_day_again_returns_the_same_page() {
    let store = new_store();
    let space = first_space(&store);
    let first = store.open_daily_note(space, &on("2026-12-20")).unwrap();
    let again = store.open_daily_note(space, &on("2026-12-20")).unwrap();
    assert!(!again.created);
    assert_eq!(first.node.id, again.node.id);
    assert_eq!(store.list_nodes(space).unwrap().len(), 2);
}

#[test]
fn another_day_is_another_page_in_the_same_folder() {
    let store = new_store();
    let space = first_space(&store);
    let a = store.open_daily_note(space, &on("2026-12-20")).unwrap();
    let b = store.open_daily_note(space, &on("2026-12-21")).unwrap();
    assert_ne!(a.node.id, b.node.id);
    assert_eq!(a.node.parent_id, b.node.parent_id);
}

#[test]
fn an_existing_journal_folder_is_reused() {
    let store = new_store();
    let space = first_space(&store);
    let journal = store.create_node(space, None, "folder", "Journal", None).unwrap();
    let note = store.open_daily_note(space, &on("2026-12-20")).unwrap();
    assert_eq!(note.node.parent_id, Some(journal.id));
    assert_eq!(store.list_nodes(space).unwrap().iter().filter(|node| node.title == "Journal").count(), 1);
}

#[test]
fn a_trashed_day_gets_a_fresh_page() {
    let store = new_store();
    let space = first_space(&store);
    let first = store.open_daily_note(space, &on("2026-12-20")).unwrap();
    store.trash_node(first.node.id).unwrap();
    let again = store.open_daily_note(space, &on("2026-12-20")).unwrap();
    assert!(again.created);
    assert_ne!(first.node.id, again.node.id);
}

#[test]
fn a_template_named_daily_shapes_the_new_page() {
    let store = new_store();
    let space = first_space(&store);
    let daily = store.create_node(space, None, "page", "Daily", None).unwrap();
    store.save_page(daily.id, r#"{"text":"{{title}} at {{time}}"}"#).unwrap();
    store.set_template(daily.id, true).unwrap();
    let note = store.open_daily_note(space, &on("2026-12-20")).unwrap();
    assert_eq!(note.node.title, "2026-12-20");
    assert_eq!(store.get_page(note.node.id).unwrap().content, r#"{"text":"2026-12-20 at 08:30"}"#);
    assert!(!store.is_template(note.node.id).unwrap());
}

#[test]
fn a_page_named_daily_that_is_not_a_template_is_ignored() {
    let store = new_store();
    let space = first_space(&store);
    let daily = store.create_node(space, None, "page", "Daily", None).unwrap();
    store.save_page(daily.id, "plain").unwrap();
    let note = store.open_daily_note(space, &on("2026-12-20")).unwrap();
    assert_eq!(store.get_page(note.node.id).unwrap().content, "");
}

#[test]
fn a_daily_template_from_another_space_is_used_when_this_space_has_none() {
    let store = new_store();
    let other = store.create_space("Work", "").unwrap().id;
    let daily = store.create_node(other, None, "page", "Daily", None).unwrap();
    store.save_page(daily.id, r#"{"d":"{{date}}"}"#).unwrap();
    store.set_template(daily.id, true).unwrap();
    let note = store.open_daily_note(first_space(&store), &on("2026-12-20")).unwrap();
    assert_eq!(store.get_page(note.node.id).unwrap().content, r#"{"d":"2026-12-20"}"#);
}

#[test]
fn an_unknown_space_is_refused() {
    assert!(new_store().open_daily_note(9999, &on("2026-12-20")).is_err());
}
