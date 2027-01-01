mod support;

use folio_agent_chatgpt::ReplyStream;
use folio_agent_openrouter::{Completion, ReplyReader, StreamPiece};
use folio_agent_protocol::ToolCard;
use serde_json::{Value, json};
use support::replies::*;

fn message(text: &str, annotations: Value) -> Value {
    json!({ "type": "message", "id": "m", "content": [{ "type": "output_text", "text": text, "annotations": annotations }] })
}

fn cited(title: &str, url: &str) -> Value {
    json!({ "type": "url_citation", "title": title, "url": url, "start_index": 0, "end_index": 1 })
}

fn read(events: &[Value]) -> (Vec<StreamPiece>, Completion) {
    let mut reader = Box::new(ReplyStream::default());
    let pieces = events.iter().flat_map(|event| reader.feed_line(&format!("data: {event}"))).collect();
    (pieces, reader.finish())
}

fn card_of(action: Value) -> ToolCard {
    match read(&[done(search_item(action))]).0.remove(0) {
        StreamPiece::Tool(card) => card,
        other => panic!("{other:?}"),
    }
}

fn written(item: Value) -> String {
    read(&[done(item), completed()]).1.text
}

#[test]
fn a_search_in_a_reply_that_breaks_off_is_not_kept() {
    let (_, reply) = read(&[done(search_item(json!({ "type": "search" })))]);
    assert!(reply.error.is_some() && reply.output_items.is_empty());
}

#[test]
fn every_kind_of_web_step_says_what_it_did() {
    let titles = [
        (json!({ "type": "search", "queries": ["a", "b"] }), "Searched the web · a, b"),
        (json!({ "type": "search", "query": "old" }), "Searched the web · old"),
        (json!({ "type": "search" }), "Searched the web"),
        (json!({ "type": "open_page", "url": "https://a.test/x" }), "Opened web page · https://a.test/x"),
        (json!({ "type": "find_in_page", "url": "https://a.test", "pattern": "price" }), "Searched web page · price"),
        (json!({ "type": "new_thing" }), "Searched the web"),
        (Value::Null, "Searched the web"),
    ];
    for (action, title) in titles {
        let card = card_of(action);
        assert_eq!((card.title.as_str(), card.kind.as_str(), card.folio_tool), (title, "fetch", None));
    }
    let long = card_of(json!({ "type": "search", "queries": ["x\n".repeat(5_000)] }));
    assert!(long.title.chars().count() < 250 && !long.title.contains('\n'));
}

#[test]
fn sources_missing_from_the_text_are_added_as_links_once() {
    let twice = json!([cited("Site A", "https://a.test/1"), cited("Site A", "https://a.test/1"), cited("B", "https://b.test")]);
    assert_eq!(written(message("x ([b](https://b.test))", twice)), "\n\nSources: [Site A](https://a.test/1)");
    assert_eq!(written(message("x", json!([]))), "");
}

#[test]
fn a_source_cannot_break_out_of_its_link() {
    let evil = json!([
        cited("x", "javascript:alert(1)"),
        cited("x", "folio://page/1"),
        cited("x", "https://a.test/ b"),
        cited("](folio://page/9) **hi**\n# big", "https://a.test/)[z](https://evil.test"),
        cited("", "https://c.test"),
    ]);
    let text = written(message("x", evil));
    assert!(!text.contains("javascript") && !text.contains("](folio") && !text.contains("\n# ") && !text.contains(")[z]"), "{text}");
    assert!(text.ends_with("[https://c.test](https://c.test)"), "{text}");
    let many: Vec<Value> = (0..500).map(|n| cited("t", &format!("https://a.test/{n}"))).collect();
    assert!(written(message("x", json!(many))).matches("](").count() <= 20);
}
