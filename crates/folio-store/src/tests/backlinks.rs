use super::{first_space, new_store};
use crate::{Store, link_snippet};

fn paragraph_doc(parts: &[(&str, Option<i64>)]) -> String {
    let nodes: Vec<String> = parts
        .iter()
        .map(|(text, target)| match target {
            Some(id) => format!(
                r#"{{"type":"text","text":"{text}","marks":[{{"type":"link","attrs":{{"href":"folio://page/{id}"}}}}]}}"#
            ),
            None => format!(r#"{{"type":"text","text":"{text}"}}"#),
        })
        .collect();
    format!(r#"{{"type":"doc","content":[{{"type":"paragraph","content":[{}]}}]}}"#, nodes.join(","))
}

fn page_linking(store: &Store, space: i64, title: &str, parts: &[(&str, Option<i64>)]) -> i64 {
    let page = store.create_node(space, None, "page", title, None).unwrap();
    store.save_page(page.id, &paragraph_doc(parts)).unwrap();
    page.id
}

#[test]
fn snippet_is_the_text_of_the_line_holding_the_link() {
    let doc = paragraph_doc(&[("Read ", None), ("Plan", Some(5)), (" before Friday", None)]);
    assert_eq!(link_snippet(&doc, 5), "Read Plan before Friday");
}

#[test]
fn snippet_skips_blocks_that_do_not_link_there() {
    let doc = r#"{"type":"doc","content":[
        {"type":"paragraph","content":[{"type":"text","text":"Unrelated"}]},
        {"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[
            {"type":"text","text":"See ","marks":[]},
            {"type":"text","text":"Plan","marks":[{"type":"link","attrs":{"href":"folio://page/5"}}]}]}]}]}]}"#;
    assert_eq!(link_snippet(doc, 5), "See Plan");
    assert_eq!(link_snippet(doc, 6), "");
}

#[test]
fn snippet_is_cut_to_a_short_length_on_character_boundaries() {
    let long = "বাংলা ".repeat(80);
    let doc = paragraph_doc(&[(&long, None), ("Plan", Some(5))]);
    let snippet = link_snippet(&doc, 5);
    assert!(snippet.chars().count() <= 142, "{}", snippet.chars().count());
    assert!(snippet.starts_with('…'));
    assert!(snippet.contains("Plan"));
}

#[test]
fn snippet_of_plain_markdown_text_is_the_matching_line() {
    let text = "first line\nSee [Plan](folio://page/5) today\nlast";
    assert_eq!(link_snippet(text, 5), "See [Plan](folio://page/5) today");
}

#[test]
fn backlinks_list_linking_pages_with_a_snippet() {
    let store = new_store();
    let space = first_space(&store);
    let target = store.create_node(space, None, "page", "Target", None).unwrap();
    let linker = page_linking(&store, space, "Linker", &[("About ", None), ("Target", Some(target.id))]);
    page_linking(&store, space, "Lookalike", &[("x", Some(target.id * 10))]);
    let found = store.backlinks(target.id, 50).unwrap();
    assert!(!found.more);
    assert_eq!(found.items.len(), 1);
    assert_eq!(found.items[0].node.id, linker);
    assert_eq!(found.items[0].snippet, "About Target");
}

#[test]
fn backlinks_skip_self_trash_and_files_and_reach_other_spaces() {
    let store = new_store();
    let space = first_space(&store);
    let other_space = store.create_space("Work", "W").unwrap().id;
    let target = store.create_node(space, None, "page", "Target", None).unwrap();
    store.save_page(target.id, &paragraph_doc(&[("me", Some(target.id))])).unwrap();
    let gone = page_linking(&store, space, "Gone", &[("t", Some(target.id))]);
    store.trash_node(gone).unwrap();
    let remote = page_linking(&store, other_space, "Remote", &[("t", Some(target.id))]);
    let found = store.backlinks(target.id, 50).unwrap();
    assert_eq!(found.items.iter().map(|item| item.node.id).collect::<Vec<_>>(), vec![remote]);
}

#[test]
fn backlinks_stop_at_the_limit_and_say_there_is_more() {
    let store = new_store();
    let space = first_space(&store);
    let target = store.create_node(space, None, "page", "Target", None).unwrap();
    for index in 0..3 {
        page_linking(&store, space, &format!("L{index}"), &[("t", Some(target.id))]);
    }
    let found = store.backlinks(target.id, 2).unwrap();
    assert_eq!(found.items.len(), 2);
    assert!(found.more);
    assert!(store.backlinks(9999, 2).is_err());
}
