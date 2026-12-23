use super::{first_space, new_store};
use crate::calendar::Moment;

fn moment() -> Moment<'static> {
    Moment::checked("2026-12-20", "09:05").unwrap()
}

fn template_page(store: &crate::Store, space: i64, title: &str, content: &str) -> i64 {
    let page = store.create_node(space, None, "page", title, None).unwrap();
    store.save_page(page.id, content).unwrap();
    store.set_template(page.id, true).unwrap();
    page.id
}

#[test]
fn a_page_can_be_marked_and_unmarked_as_a_template() {
    let store = new_store();
    let page = store.create_node(first_space(&store), None, "page", "Brief", None).unwrap();
    assert!(!store.is_template(page.id).unwrap());
    store.set_template(page.id, true).unwrap();
    store.set_template(page.id, true).unwrap();
    assert!(store.is_template(page.id).unwrap());
    assert_eq!(store.list_templates().unwrap().len(), 1);
    store.set_template(page.id, false).unwrap();
    assert!(store.list_templates().unwrap().is_empty());
}

#[test]
fn only_a_live_page_can_be_a_template() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "F", None).unwrap();
    assert!(store.set_template(folder.id, true).is_err());
    let page = store.create_node(space, None, "page", "P", None).unwrap();
    store.trash_node(page.id).unwrap();
    assert!(store.set_template(page.id, true).is_err());
}

#[test]
fn templates_from_every_space_are_listed_and_trashed_ones_hidden() {
    let store = new_store();
    let other = store.create_space("Work", "").unwrap().id;
    let here = template_page(&store, first_space(&store), "Here", "");
    let there = template_page(&store, other, "There", "");
    let titles: Vec<String> = store.list_templates().unwrap().into_iter().map(|node| node.title).collect();
    assert_eq!(titles, vec!["Here", "There"]);
    store.trash_node(here).unwrap();
    assert_eq!(store.list_templates().unwrap()[0].id, there);
    store.restore_node(here).unwrap();
    assert_eq!(store.list_templates().unwrap().len(), 2);
}

#[test]
fn a_copy_is_not_a_template_and_the_template_is_untouched() {
    let store = new_store();
    let space = first_space(&store);
    let template = template_page(&store, space, "Brief {{date}}", "{\"x\":\"{{date}}\"}");
    let copy = store.create_from_template(template, space, None, None, &moment()).unwrap();
    assert!(!store.is_template(copy.id).unwrap());
    assert_eq!(store.get_page(template).unwrap().content, "{\"x\":\"{{date}}\"}");
    assert_eq!(store.get_node(template).unwrap().title, "Brief {{date}}");
}

#[test]
fn the_copy_fills_placeholders_in_title_and_body() {
    let store = new_store();
    let space = first_space(&store);
    let body = r#"{"type":"doc","content":[{"type":"text","text":"{{title}} | {{date}} | {{time}}"}]}"#;
    let template = template_page(&store, space, "Meeting {{date}}", body);
    let copy = store.create_from_template(template, space, None, None, &moment()).unwrap();
    assert_eq!(copy.title, "Meeting 2026-12-20");
    let content = store.get_page(copy.id).unwrap().content;
    assert!(content.contains("Meeting 2026-12-20 | 2026-12-20 | 09:05"), "{content}");
}

#[test]
fn a_given_title_wins_and_stays_valid_json() {
    let store = new_store();
    let space = first_space(&store);
    let template = template_page(&store, space, "T", r#"{"text":"{{title}}"}"#);
    let copy = store.create_from_template(template, space, None, Some("Say \"hi\""), &moment()).unwrap();
    assert_eq!(copy.title, "Say \"hi\"");
    let value: serde_json::Value = serde_json::from_str(&store.get_page(copy.id).unwrap().content).unwrap();
    assert_eq!(value["text"], "Say \"hi\"");
}

#[test]
fn the_copy_goes_into_the_chosen_space_and_folder_at_the_end() {
    let store = new_store();
    let other = store.create_space("Work", "").unwrap().id;
    let template = template_page(&store, first_space(&store), "T", "");
    let folder = store.create_node(other, None, "folder", "Inbox", None).unwrap();
    store.create_node(other, Some(folder.id), "page", "Old", None).unwrap();
    let copy = store.create_from_template(template, other, Some(folder.id), None, &moment()).unwrap();
    assert_eq!((copy.space_id, copy.parent_id, copy.position), (other, Some(folder.id), 1));
    assert!(store.create_from_template(template, other, Some(9999), None, &moment()).is_err());
}

#[test]
fn child_pages_are_copied_and_filled_too() {
    let store = new_store();
    let space = first_space(&store);
    let template = template_page(&store, space, "Project", "");
    let child = store.create_node(space, Some(template), "page", "Notes {{date}}", None).unwrap();
    store.save_page(child.id, r#"{"t":"{{date}}"}"#).unwrap();
    let copy = store.create_from_template(template, space, None, None, &moment()).unwrap();
    let nodes = store.list_nodes(space).unwrap();
    let copied_child = nodes.iter().find(|node| node.parent_id == Some(copy.id)).unwrap();
    assert_eq!(copied_child.title, "Notes 2026-12-20");
    assert_eq!(store.get_page(copied_child.id).unwrap().content, r#"{"t":"2026-12-20"}"#);
    assert!(!store.is_template(copied_child.id).unwrap());
}

#[test]
fn a_page_that_is_not_a_template_is_refused() {
    let store = new_store();
    let space = first_space(&store);
    let page = store.create_node(space, None, "page", "Plain", None).unwrap();
    let error = store.create_from_template(page.id, space, None, None, &moment()).unwrap_err();
    assert_eq!(error, "This page is not a template");
}

#[test]
fn a_copy_never_goes_deeper_than_the_limit() {
    let store = new_store();
    let space = first_space(&store);
    let template = template_page(&store, space, "T", "");
    let mut parent = None;
    for level in 0..crate::MAX_DEPTH {
        parent = Some(store.create_node(space, parent, "folder", &format!("L{level}"), None).unwrap().id);
    }
    let error = store.create_from_template(template, space, parent, None, &moment()).unwrap_err();
    assert_eq!(error, "Pages can be nested 8 levels deep at most");
}

#[test]
fn starter_templates_are_made_only_on_demand_and_only_once() {
    let store = new_store();
    let space = first_space(&store);
    assert!(store.list_nodes(space).unwrap().is_empty());
    assert!(store.list_templates().unwrap().is_empty());
    let made = store.add_starter_templates(space).unwrap();
    let titles: Vec<&str> = made.iter().map(|node| node.title.as_str()).collect();
    assert_eq!(titles, vec!["Meeting notes", "Project brief", "Weekly review"]);
    assert_eq!(store.list_templates().unwrap().len(), 3);
    let folder = store.list_nodes(space).unwrap().into_iter().find(|node| node.title == "Templates").unwrap();
    assert!(made.iter().all(|node| node.parent_id == Some(folder.id)));
    assert!(store.add_starter_templates(space).unwrap().is_empty());
    assert_eq!(store.list_templates().unwrap().len(), 3);
}

#[test]
fn starter_templates_hold_placeholders_that_fill_in() {
    let store = new_store();
    let space = first_space(&store);
    let made = store.add_starter_templates(space).unwrap();
    let copy = store.create_from_template(made[0].id, space, None, None, &moment()).unwrap();
    let content = store.get_page(copy.id).unwrap().content;
    assert!(content.contains("2026-12-20") && !content.contains("{{date}}"), "{content}");
}

#[test]
fn a_template_used_inside_itself_is_copied_once() {
    let store = new_store();
    let space = first_space(&store);
    let template = template_page(&store, space, "Brief", "");
    store.create_node(space, Some(template), "page", "Notes", None).unwrap();
    let copy = store.create_from_template(template, space, Some(template), None, &moment()).unwrap();
    let nodes = store.list_nodes(space).unwrap();
    assert_eq!(copy.parent_id, Some(template));
    assert_eq!(nodes.iter().filter(|node| node.parent_id == Some(copy.id)).count(), 1);
    assert_eq!(nodes.len(), 4);
}
